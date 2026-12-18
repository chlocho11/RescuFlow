"""Saved synthetic SOS -> message extraction -> Admin RPC, using rollback and fixtures."""
import argparse
from datetime import datetime, timezone
import importlib.util
import json
import os
from pathlib import Path
import sys
import uuid

import psycopg
from psycopg.types.json import Jsonb

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ai-service"))
from tests.helpers import FixtureProvider


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8-sig"))


def model_result(case, recorded_output=None):
    if recorded_output:
        captured = read(recorded_output)
        assert captured["case"] == case, "Captured response belongs to a different test case"
        return json.loads(captured["returned_text"])
    if case == "FIRST-01":
        return json.loads(read("ai-service/evaluation/first-01-simple-live.json")["returned_text"])
    assessment = read("dev-mocks/first-batch-offline.json")[case]
    return {"summary": assessment["summary"], "reported_facts": [
        {key: fact[key] for key in ("field", "value", "excerpts")}
        for fact in assessment["reported_facts"]]}


def run(case="FIRST-01", fail=False, recorded_output=None, fresh_evidence=False):
    helper = load_module("review_test_helper", ROOT / "scripts/test-ai-review-roundtrip.py")
    worker = load_module("message_review_worker", ROOT / "scripts/ai-local-worker.py")
    database = worker.validate_local_dsn(os.environ["AI_LOCAL_DATABASE_URL"])
    form = next(row["report"] for row in read("ai-service/evaluation/first-live.json") if row["id"] == case)
    evidence = read("dev-mocks/panic-evidence.json")
    if fresh_evidence:
        # Generate an explicitly synthetic monitoring scenario at this test time.
        # Shift the source intervals together, keeping their original ages.
        reported = datetime.fromisoformat(evidence["reported_at"])
        now = datetime.now(timezone.utc)
        shift = now - reported
        evidence["reported_at"] = now.isoformat()
        for item in evidence["candidates"]:
            for key in ("issued_at", "observed_at", "fetched_at", "valid_until"):
                if item.get(key):
                    item[key] = (datetime.fromisoformat(item[key]) + shift).isoformat()
    original = {
        "description": form["description"], "people": form["people"], "emergency": form["emergency"],
        "waterLevel": form["water_level"], "extraHelp": form["extra_help"],
        "reportedUrgency": form["reported_urgency"], "location": evidence["location"],
    }
    generated = model_result(case, recorded_output)
    if fail:
        generated["summary"] = form["description"]
    provider = FixtureProvider(generated)
    reference = uuid.uuid4()
    reviewer = f"TEST-ONLY-message-reviewer-{reference}"
    with psycopg.connect(**database, autocommit=True, connect_timeout=5) as db:
        with db.transaction(force_rollback=True), helper.synthetic_monitoring_root(worker), \
                helper.local_service(provider, assessment_mode="message-only") as (url, token):
            db.execute("insert into public.sos_reviewers(firebase_uid) values (%s)", (reviewer,))
            db.execute("insert into public.citizen_sos_requests(sos_id,citizen_firebase_uid,submission_key,original_report_data,received_at) "
                       "values (%s,%s,%s,%s,%s)",
                       (reference, "TEST-ONLY-message-citizen", uuid.uuid4(), Jsonb(original), evidence["reported_at"]))
            store = worker.PostgresStore(db)
            job = store.enqueue(str(reference), cache_candidates=evidence["candidates"])
            snapshot = db.execute("select evidence_bundle from public.sos_ai_jobs where job_id=%s", (job,)).fetchone()[0]
            assert store.enqueue(str(reference), cache_candidates=[]) == job
            outcome = worker.run_once(store, [str(reference)], token, worker.http_transport(url))
            assert outcome["state"] == ("failed" if fail else "succeeded"), outcome
            assert provider.payloads == [{"message": form["description"]}]
            assert worker.run_once(store, [str(reference)], token, worker.http_transport(url)) == {"state": "idle"}
            assert len(provider.payloads) == 1
            db.execute("set local role authenticated")
            claims = {"sub": reviewer, "aud": "rescuflow", "iss": "https://securetoken.google.com/rescuflow",
                      "email_verified": True}
            db.execute("select set_config('request.jwt.claims',%s,true)", (json.dumps(claims),))
            result = db.execute("select public.get_sos_ai_assessment(%s)", (reference,)).fetchone()[0]
            stored = db.execute("select original_report_data,sos_status from public.citizen_sos_requests where sos_id=%s",
                                (reference,)).fetchone()
            assert stored == (original, "under_review")
            assert result["state"] == ("failed" if fail else "succeeded"), result
            if fail:
                assert result["assessment"] is None
            else:
                assert result["assessment"]["summary"] == generated["summary"]
                assert result["provenance"]["extraction_contract"] == "message-extraction-v1"
                assert result["evidence_bundle"] == snapshot
                if fresh_evidence:
                    checks = result["evidence_bundle"]["checks"]
                    assert sum(check["coverage"]["usable"] for check in checks) == 3
                    assert checks[0]["kind"] == "location" and not checks[0]["coverage"]["usable"]
                else:
                    assert [{key: value for key, value in check.items() if key != "coverage"}
                            for check in result["evidence_bundle"]["checks"]] == evidence["checks"]
                assessment = result["assessment"]
                if case == "FIRST-01":
                    assert [f["value"] for f in assessment["reported_facts"] if f["field"] == "people"] == ["4"]
                    assert [f["value"] for f in assessment["reported_facts"] if f["field"] == "extra_help"] == ["1 child"]
                    assert not any(c["field"] == "water_level" for c in assessment["conflicts"])
                if case == "FIRST-02":
                    assert any(c["field"] == "people" for c in assessment["conflicts"])
            # Every non-reviewer receives a database permission failure.
            db.execute("select set_config('request.jwt.claims',%s,true)",
                       (json.dumps({**claims, "sub": "TEST-ONLY-message-citizen"}),))
            try:
                with db.transaction():
                    db.execute("select public.get_sos_ai_assessment(%s)", (reference,)).fetchone()
            except psycopg.errors.InsufficientPrivilege:
                pass
            else:
                raise AssertionError("Private AI assessment exposed to Citizen")
        assert not db.execute("select exists(select 1 from public.citizen_sos_requests where sos_id=%s)",
                              (reference,)).fetchone()[0]
    return {"original": original, "assessment": result}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--case", choices=["FIRST-01", "FIRST-02", "FIRST-03", "FIRST-04"], default="FIRST-01")
    parser.add_argument("--failed-output", action="store_true")
    parser.add_argument("--recorded-output", type=Path, help="Replay a recorded synthetic provider response without a model call")
    parser.add_argument("--fresh-evidence", action="store_true", help="Generate the synthetic monitoring scenario at the test time")
    parser.add_argument("--output", type=Path, help="Write a new synthetic reviewer export")
    args = parser.parse_args()
    exported = run(args.case, args.failed_output, args.recorded_output, args.fresh_evidence)
    if args.output:
        with args.output.open("x", encoding="utf-8") as destination:
            json.dump(exported, destination, ensure_ascii=False, indent=2)
    print(f"Passed {args.case}: saved SOS, message-only HTTP, private reviewer read, original integrity, rollback.")
