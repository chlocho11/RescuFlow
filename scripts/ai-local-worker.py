"""One-shot LOCAL/SYNTHETIC AI pilot runner. No schedule or paid calls by default.

Run with ai-service/.venv/Scripts/python.exe; use --help for configuration.
No report text, tokens, database credentials or provider error bodies are logged.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import importlib.util
import ipaddress
import json
import os
from pathlib import Path
import socket
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener
import uuid

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "ai-service"))


def is_loopback(host):
    if host == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def validate_local_dsn(dsn):
    from psycopg.conninfo import conninfo_to_dict
    try:
        values = conninfo_to_dict(dsn)
    except Exception:
        raise ValueError("invalid_local_database_configuration") from None
    if not values.get("host") or not is_loopback(values["host"]):
        raise ValueError("loopback_database_required")
    if "hostaddr" in values and not is_loopback(values["hostaddr"]):
        raise ValueError("loopback_database_required")
    if values.get("service") or values.get("servicefile") or values.get("passfile"):
        raise ValueError("explicit_local_database_required")
    for name in ("PGHOST", "PGHOSTADDR"):
        if os.environ.get(name) and not is_loopback(os.environ[name]):
            raise ValueError("conflicting_database_environment")
    if os.environ.get("PGSERVICE") or os.environ.get("PGSERVICEFILE"):
        raise ValueError("conflicting_database_environment")
    # libpq otherwise accepts PGHOSTADDR even when host is explicitly localhost.
    # Pin the actual network address and pass these options to connect, not raw DSN.
    values["hostaddr"] = values.get("hostaddr") or ("127.0.0.1" if values["host"] == "localhost" else values["host"])
    return values


def validate_service_url(url):
    parsed = urlsplit(url)
    if parsed.scheme != "http" or not is_loopback(parsed.hostname or "") or parsed.username or parsed.password:
        raise ValueError("loopback_http_service_required")
    if parsed.path not in ("", "/") or parsed.query or parsed.fragment:
        raise ValueError("service_base_url_required")
    # Validate the port now rather than after the job is claimed.
    _ = parsed.port
    return url.rstrip("/") + "/v1/assess-sos"


def normalized_request(payload):
    from app.contracts import AssessmentRequest
    return AssessmentRequest.model_validate_json(json.dumps(payload)).model_dump(mode="json")


def input_hash(payload, include_checks=False):
    from app.assessment import canonical_hash, redact
    normalized = normalized_request(payload)
    minimized = {"report": normalized["report"], "evidence_bundle": normalized["evidence_bundle"]}
    minimized["report"]["description"] = redact(minimized["report"]["description"])
    if not include_checks:
        minimized['evidence_bundle'].pop('checks', None)
    return canonical_hash(minimized)


def validate_result(result, payload):
    from app.assessment import PROMPT_VERSION, redact, validate_assessment
    from app.contracts import AssessmentRequest
    request = AssessmentRequest.model_validate_json(json.dumps(payload))
    request.report.description = redact(request.report.description)
    if not isinstance(result, dict) or set(result) != {"assessment", "provenance", "evidence_bundle"}:
        raise ValueError("invalid_output")
    validate_assessment(result["assessment"], request)
    provenance = result["provenance"]
    if not isinstance(provenance, dict) or provenance.get("provider") != "openai" or provenance.get("schema_version") != "1" or provenance.get("prompt_version") != PROMPT_VERSION:
        raise ValueError("invalid_output")
    if provenance.get("input_hash") != input_hash(payload, provenance.get("extraction_contract") == "message-evidence-v2") or result["evidence_bundle"] != request.evidence_bundle.model_dump(mode="json"):
        raise ValueError("invalid_output")
    if not isinstance(provenance.get("model"), str) or not 1 <= len(provenance["model"]) <= 160:
        raise ValueError("invalid_output")
    generated = datetime.fromisoformat(provenance.get("generated_at", "").replace("Z", "+00:00"))
    if generated.tzinfo is None or type(provenance.get("duration_ms")) is not int or provenance["duration_ms"] < 0:
        raise ValueError("invalid_output")
    if not isinstance(provenance.get("token_usage"), dict) or provenance.get("evidence_ids") != [x.id for x in request.evidence_bundle.items]:
        raise ValueError("invalid_output")
    return result


class ServiceError(Exception):
    def __init__(self, code):
        self.code = code
        super().__init__(code)


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def http_transport(service_url):
    endpoint = validate_service_url(service_url)
    # Ignore environment proxies so loopback content never leaves via a proxy.
    opener = build_opener(ProxyHandler({}), NoRedirects())

    def send(payload, token):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        if len(body) > 65536:
            raise ServiceError("invalid_input")
        request = Request(endpoint, body, {"Authorization": "Bearer " + token, "Content-Type": "application/json"}, method="POST")
        try:
            with opener.open(request, timeout=30) as response:
                raw = response.read(65537)
                if len(raw) > 65536:
                    raise ServiceError("invalid_output")
                return json.loads(raw)
        except HTTPError as exc:
            # Error bodies may contain request content; deliberately discard them.
            code = "authentication_failed" if exc.code in (401, 403) else "provider_unavailable" if exc.code == 503 else "invalid_output"
            raise ServiceError(code) from None
        except (socket.timeout, TimeoutError):
            raise ServiceError("provider_timeout") from None
        except URLError:
            raise ServiceError("service_unavailable") from None
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise ServiceError("invalid_output") from None
    return send


def run_once(store, references, token, transport):
    job = store.claim(references)
    if job is None:
        return {"state": "idle"}
    error = None
    try:
        if job.get("request_reference") not in references or not job.get("report", {}).get("description", "").startswith("TEST ONLY"):
            raise ServiceError("invalid_input")
        if not token:
            raise ServiceError("configuration_missing")
        from app.assessment import PROMPT_VERSION
        if job.get("prompt_version") != PROMPT_VERSION:
            raise ServiceError("invalid_input")
        payload = normalized_request({key: job[key] for key in ("request_reference", "input_version", "schema_version", "report", "evidence_bundle")})
        result = transport(payload, token)
        validate_result(result, payload)
    except ServiceError as exc:
        error = exc.code
    except (TimeoutError, socket.timeout):
        error = "provider_timeout"
    except Exception:
        error = "invalid_output"
    if error is not None:
        # A timeout/refusal/transport error is never an automatic paid retry.
        store.fail(job, error, retryable=False)
        return {"state": "failed", "error_code": error}
    # Persistence errors propagate without another provider request. The leased
    # job records uncertainty; a saved result is immutable and finish is idempotent.
    return store.finish(job, result)


class PostgresStore:
    def __init__(self, connection):
        self.connection = connection

    def claim(self, references):
        return self.connection.execute("select public.claim_sos_ai_job(%s::uuid[])", (references,)).fetchone()[0]

    def fail(self, job, error_code, retryable=False):
        self.connection.execute("select public.fail_sos_ai_job(%s::uuid,%s::uuid,%s,%s)", (job["id"], job["lease_token"], error_code, retryable))

    def finish(self, job, result):
        from psycopg.types.json import Jsonb
        return self.connection.execute("select public.finish_sos_ai_job(%s::uuid,%s::uuid,%s::jsonb)", (job["id"], job["lease_token"], Jsonb(result))).fetchone()[0]

    def enqueue(self, reference, *, cache_candidates=None):
        from app.contracts import EvidenceBundle
        from psycopg.types.json import Jsonb
        row = self.connection.execute("select original_report_data,received_at from public.citizen_sos_requests where sos_id=%s::uuid", (reference,)).fetchone()
        if row is None or not row[0].get("description", "").startswith("TEST ONLY"):
            raise ValueError("synthetic_report_required")
        adapter_path = REPO_ROOT / "scripts" / "ai-local-evidence.py"
        if adapter_path.exists():
            spec = importlib.util.spec_from_file_location("ai_local_evidence", adapter_path)
            adapter = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(adapter)
            if cache_candidates is None:
                cache = self.connection.execute(
                    "select selangor_warning_data,warnings_fetched_at from public.weather_forecasts where district_id='Ds057'"
                ).fetchone()
                cache_candidates = adapter.warning_candidates(cache, row[1])
            evidence = adapter.build_evidence_bundle(row[0], row[1], REPO_ROOT, cache_candidates)
        else:
            evidence = {"items": [], "limitations": ["Trusted local monitoring evidence adapter is unavailable."]}
        evidence = EvidenceBundle.model_validate_json(json.dumps(evidence)).model_dump(mode="json")
        return self.connection.execute("select public.enqueue_sos_ai(%s::uuid,%s::jsonb)", (reference, Jsonb(evidence))).fetchone()[0]


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", action="append", required=True, help="Explicit TEST ONLY report UUID; repeat up to 20")
    parser.add_argument("--enqueue", action="store_true", help="Snapshot selected local evidence before claiming")
    parser.add_argument("--run", action="store_true", help="Mutate local jobs once; omitted means configuration check only")
    parser.add_argument("--call-service", action="store_true", help="Requires AI_LOCAL_ALLOW_SERVICE_CALLS=1; default performs no HTTP/provider request")
    args = parser.parse_args(argv)
    try:
        references = list(dict.fromkeys(str(uuid.UUID(value)) for value in args.reference))
        if not 1 <= len(references) <= 20:
            raise ValueError("bounded_allowlist_required")
        dsn = os.environ.get("AI_LOCAL_DATABASE_URL", "")
        database_options = validate_local_dsn(dsn)
        service_url = os.environ.get("AI_SERVICE_URL", "http://127.0.0.1:8000")
        validate_service_url(service_url)
        if args.call_service and os.environ.get("AI_LOCAL_ALLOW_SERVICE_CALLS") != "1":
            raise ValueError("service_calls_not_enabled")
        token = os.environ.get("AI_SERVICE_TOKEN") if args.call_service else None
        if not args.run:
            print(json.dumps({"state": "configuration_checked", "database": "loopback", "allowlisted_count": len(references), "service_calls": False}))
            return 0
        import psycopg
        # No persistent connection, pooled workers, scheduler, or hidden DSN fallback.
        with psycopg.connect(**database_options, autocommit=True, connect_timeout=5) as connection:
            store = PostgresStore(connection)
            if args.enqueue:
                for reference in references:
                    store.enqueue(reference)
            result = run_once(store, references, token, http_transport(service_url))
            print(json.dumps(result))
            return 0 if result["state"] in ("succeeded", "idle") else 2
    except Exception:
        # Never echo configuration, provider response or private exception text.
        print(json.dumps({"state": "unavailable", "error_code": "local_worker_configuration_or_persistence_failed"}))
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
