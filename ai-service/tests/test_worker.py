"""Controlled local worker checks; no real provider or hosted database calls."""
import importlib.util
from pathlib import Path
import sys
import uuid

import pytest


def load_worker():
    path = Path(__file__).resolve().parents[2] / "scripts" / "ai-local-worker.py"
    assert path.exists(), "Local worker has not been implemented"
    spec = importlib.util.spec_from_file_location("ai_local_worker", path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def test_rejects_hosted_database_and_nonloopback_service_before_connection():
    worker = load_worker()
    for dsn in ["postgresql://postgres@db.example.com:5432/postgres", "dbname=postgres", "host=localhost hostaddr=8.8.8.8 dbname=postgres", "host=localhost,remote dbname=postgres"]:
        with pytest.raises(ValueError):
            worker.validate_local_dsn(dsn)
    for url in ["https://example.com", "http://localhost@evil.test", "file:///tmp/service", "http://127.0.0.1:8000/redirect?url=x"]:
        with pytest.raises(ValueError):
            worker.validate_service_url(url)
    assert worker.validate_local_dsn("postgresql://postgres@127.0.0.1:54322/postgres")
    assert worker.validate_service_url("http://127.0.0.1:8000") == "http://127.0.0.1:8000/v1/assess-sos"


def test_pins_loopback_hostaddr_despite_inherited_libpq_override(monkeypatch):
    worker = load_worker()
    monkeypatch.setenv("PGHOSTADDR", "203.0.113.10")
    with pytest.raises(ValueError):
        worker.validate_local_dsn("host=127.0.0.1 port=54322 dbname=postgres user=postgres")
    monkeypatch.delenv("PGHOSTADDR")
    monkeypatch.setenv("PGSERVICE", "remote")
    with pytest.raises(ValueError):
        worker.validate_local_dsn("host=127.0.0.1 port=54322 dbname=postgres user=postgres")
    monkeypatch.delenv("PGSERVICE")
    values = worker.validate_local_dsn("host=127.0.0.1 port=54322 dbname=postgres user=postgres")
    assert values["hostaddr"] == "127.0.0.1"


class Store:
    """Only database transport is replaced; real worker validation/execution runs."""
    def __init__(self, description="TEST ONLY two adults need evacuation"):
        self.job = {"id": str(uuid.UUID(int=1)), "lease_token": str(uuid.UUID(int=2)),
                    "request_reference": str(uuid.UUID(int=3)), "input_version": 1,
                    "original_hash": "b" * 64, "attempts": 1, "schema_version": "1", "prompt_version": "sos-v2",
                    "report": {"description": description, "emergency": "Evacuation help", "people": 2,
                               "water_level": None, "reported_urgency": None, "extra_help": []},
                    "evidence_bundle": {"items": [], "limitations": []}}
        self.failures = []
        self.saved = []

    def claim(self, references):
        return self.job

    def fail(self, job, error_code, retryable=False):
        self.failures.append((error_code, retryable))

    def finish(self, job, result):
        self.saved.append(result)
        return {"state": "succeeded", "assessment_id": str(uuid.UUID(int=4))}


def test_unconfigured_worker_records_failure_without_transport_call():
    worker = load_worker()
    store = Store()
    def forbidden(*args):
        pytest.fail("Default worker must not request a provider")
    outcome = worker.run_once(store, [str(uuid.UUID(int=3))], None, forbidden)
    assert outcome == {"state": "failed", "error_code": "configuration_missing"}
    assert store.failures == [("configuration_missing", False)]
    assert store.saved == []


@pytest.mark.parametrize("description,reference", [("Real report", str(uuid.UUID(int=3))), ("TEST ONLY synthetic", str(uuid.UUID(int=99)))])
def test_worker_rejects_non_synthetic_or_non_allowlisted_claims(description, reference):
    worker = load_worker()
    store = Store(description)
    def forbidden(*args):
        pytest.fail("Unallowlisted content must not leave worker")
    outcome = worker.run_once(store, [reference], "local-test-token", forbidden)
    assert outcome["error_code"] == "invalid_input"
    assert store.failures == [("invalid_input", False)]


def test_worker_timeout_is_terminal_and_never_retries_uncertain_request():
    worker = load_worker()
    store = Store()
    def timeout(*args):
        raise TimeoutError()
    outcome = worker.run_once(store, [str(uuid.UUID(int=3))], "local-test-token", timeout)
    assert outcome["error_code"] == "provider_timeout"
    assert store.failures == [("provider_timeout", False)]
    assert store.saved == []


def test_invalid_response_never_persists_assessment():
    worker = load_worker()
    store = Store()
    outcome = worker.run_once(store, [str(uuid.UUID(int=3))], "local-test-token", lambda *_: {"assessment": {"summary": "invented"}})
    assert outcome["error_code"] == "invalid_output"
    assert store.saved == []


def test_worker_success_uses_service_validator_and_minimized_request():
    worker = load_worker()
    store = Store()
    def controlled_service(payload, token):
        # Assert worker sends only the frozen service request, never internal leases/hash or location.
        assert set(payload) == {"request_reference", "input_version", "schema_version", "report", "evidence_bundle"}
        assert token == "local-test-token"
        return {"assessment": {"summary": "Two adults report an evacuation need.", "reported_facts": [{"field":"people","value":"2","evidence_ids":["report:description"],"excerpts":["two adults"]}], "conflicts": [],
                "unknowns": ["Water level unknown"], "clarification_questions": [], "context_assessment": [],
                "resource_recommendations": [], "limitations": ["TEST ONLY controlled output"]},
                "provenance": {"provider": "openai", "model": "controlled-test", "schema_version": "1", "prompt_version": "sos-v2",
                "input_hash": worker.input_hash(payload), "evidence_ids": [], "generated_at": "2026-11-24T00:00:00Z", "duration_ms": 1,
                "token_usage": {"input_tokens": None, "output_tokens": None, "total_tokens": None}},
                "evidence_bundle": {"items": [], "limitations": []}}
    outcome = worker.run_once(store, [str(uuid.UUID(int=3))], "local-test-token", controlled_service)
    assert outcome["state"] == "succeeded"
    assert len(store.saved) == 1
    assert store.failures == []


def test_worker_rejects_job_with_old_prompt_before_provider_call():
    worker = load_worker()
    store = Store()
    store.job["prompt_version"] = "sos-v1"
    def unexpected(*_):
        pytest.fail("A v1 job must not spend a v2 provider call")
    outcome = worker.run_once(store, [store.job["request_reference"]], "local-test-token", unexpected)
    assert outcome == {"state": "failed", "error_code": "invalid_input"}
    assert not store.saved
