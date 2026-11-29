"""Exercise the local TEST ONLY SOS → worker → FastAPI → Admin read path; roll back all rows."""
import argparse
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
import importlib.util
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import sys
import tempfile
import threading
import time
import uuid

import psycopg
from psycopg.types.json import Jsonb
import uvicorn


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ai-service"))
from app.main import create_app
from tests.helpers import FixtureProvider


@contextmanager
def local_service(provider):
    token = secrets.token_urlsafe(32)
    app = create_app(token=token, expires_at=datetime.now(timezone.utc) + timedelta(minutes=2),
                     provider=provider)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        sock.listen()
        server = uvicorn.Server(uvicorn.Config(app, log_level="error", access_log=False))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            deadline = time.monotonic() + 8
            while thread.is_alive() and not server.started and time.monotonic() < deadline:
                time.sleep(.02)
            if not server.started:
                raise RuntimeError("Loopback FastAPI startup failed")
            yield f"http://127.0.0.1:{sock.getsockname()[1]}", token
        finally:
            server.should_exit = True
            thread.join(timeout=8)


@contextmanager
def synthetic_monitoring_root(worker):
    # Keep mutable manual station snapshots outside this deterministic test.
    with tempfile.TemporaryDirectory() as name:
        root = Path(name)
        for path in ("scripts/ai-local-evidence.py", "supabase/functions/_shared/homeAreas.ts"):
            dest = root / path
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / path, dest)
        worker.REPO_ROOT = root
        yield


def run(without_monitoring=False, conflicting_location=False, landmark=None):
    spec = importlib.util.spec_from_file_location("local_worker", ROOT / "scripts/ai-local-worker.py")
    worker = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(worker)
    database = worker.validate_local_dsn(os.environ["AI_LOCAL_DATABASE_URL"])
    fixture = json.loads((ROOT / "dev-mocks/panic-review.json").read_text(encoding="utf-8"))
    scenario = json.loads((ROOT / "dev-mocks/panic-evidence.json").read_text(encoding="utf-8"))
    form = fixture["report"]
    candidates = [] if without_monitoring else scenario["candidates"]
    expected = scenario["unavailable_checks" if without_monitoring else "checks"]
    reference = uuid.uuid4()
    reviewer = f"TEST-ONLY-reviewer-{reference}"
    original = {
        "description": "TEST ONLY — " + form["description"], "people": form["people"],
        "emergency": form["emergency"], "waterLevel": form["water_level"],
        "location": scenario["location"], "extraHelp": form["extra_help"], "reportedUrgency": form["reported_urgency"],
    }
    if conflicting_location:
        # A definite conflicting locality is a separate case from the ambiguous "KK" example.
        original["description"] += " di Subang Jaya."
        fixture["assessment"]["summary"] += " The message gives Subang Jaya as the locality."
        fixture["assessment"]["reported_facts"].append({
            "field": "location_clue", "value": "Subang Jaya",
            "evidence_ids": ["report:description"], "excerpts": ["di Subang Jaya"],
        })
    provider = FixtureProvider(fixture["assessment"])
    with psycopg.connect(**database, autocommit=True, connect_timeout=5) as db:
        with db.transaction(force_rollback=True), synthetic_monitoring_root(worker), local_service(provider) as (url, token):
            db.execute("insert into public.sos_reviewers(uid) values (%s)", (reviewer,))
            db.execute("insert into public.citizen_sos_requests(reference, uid, submission_key, original, received_at) "
                       "values (%s, %s, %s, %s, %s)", (reference, "TEST-ONLY-citizen", uuid.uuid4(), Jsonb(original), scenario["reported_at"]))
            store = worker.PostgresStore(db)
            assert store.enqueue(str(reference), cache_candidates=candidates) == store.enqueue(str(reference), cache_candidates=candidates)
            outcome = worker.run_once(store, [str(reference)], token, worker.http_transport(url))
            assert outcome["state"] == "succeeded", outcome
            assert len(provider.payloads) == 1
            if landmark:
                example = json.loads((ROOT / "dev-mocks/kk-landmarks.json").read_text(encoding="utf-8"))[landmark]
                places = [
                    {"place_id": letter, "brand": "KK Mart", "name": f"KK Mart on Jalan Contoh {letter}",
                     "lat": latitude, "lng": 101.442338}
                    for letter, latitude in [("A", 3.042582), ("B", 3.043582)][:{"none": 0, "one": 1, "multiple": 2}[landmark]]
                ]
                db.execute("insert into public.sos_landmark_snapshots(assessment_id, places) values (%s,%s)",
                           (outcome["assessment_id"], Jsonb(places)))
            db.execute("set local role authenticated")
            claims = {"sub": reviewer, "aud": "rescuflow", "iss": "https://securetoken.google.com/rescuflow",
                      "email_verified": True}
            db.execute("select set_config('request.jwt.claims', %s, true)", (json.dumps(claims),))
            assert db.execute("select public.can_review_citizen_sos()").fetchone()[0]
            if landmark:
                actual = db.execute("select public.get_sos_landmark_check(%s)", (reference,)).fetchone()[0]
                assert actual["status"] == example["status"] and actual["candidates"] == example["candidates"], actual
            priority, reason = db.execute(
                "select public.priority_level(r), public.priority_reason(r) "
                "from public.citizen_sos_requests r where reference=%s", (reference,)
            ).fetchone()
            assert priority == "high" and reason, (priority, reason)
            stored = db.execute("select original from public.citizen_sos_requests where reference=%s",
                                (reference,)).fetchone()[0]
            result = db.execute("select public.get_sos_ai_assessment(%s)", (reference,)).fetchone()[0]
            checks = result["evidence_bundle"]["checks"]
            if conflicting_location:
                by_kind = {item["kind"]: item for item in checks}
                assert by_kind["location"]["status"] == "discrepancy"
                assert "Petaling" in by_kind["location"]["detail"] and "Klang" in by_kind["location"]["detail"]
                assert [item for item in checks if item["kind"] != "location"] == [item for item in expected if item["kind"] != "location"]
            else:
                assert checks == expected, checks
            assert stored == original
            assert result["state"] == "succeeded" and result["assessment_id"] == outcome["assessment_id"]
            assert result["assessment"] == fixture["assessment"]
            assert result["provenance"]["prompt_version"] == "sos-v2"
            assert not result["resources_reviewed"]
        assert not db.execute("select exists(select 1 from public.citizen_sos_requests where reference=%s)",
                              (reference,)).fetchone()[0]
    return {"original": stored, "assessment": result, "priority_level": priority, "priority_reason": reason}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Optional new JSON file for this synthetic Admin view")
    parser.add_argument("--landmark", choices=["one", "multiple", "none"], help="Compare the Admin preview to a saved local place snapshot")
    scenario = parser.add_mutually_exclusive_group()
    scenario.add_argument("--conflicting-location", action="store_true", help="Verify a conflicting stated district still returns a cleaned assessment")
    scenario.add_argument("--without-monitoring", action="store_true", help="Verify the same SOS is summarized when all evidence checks are insufficient")
    args = parser.parse_args()
    evidence = run(args.without_monitoring, args.conflicting_location, args.landmark)
    if args.output:
        with args.output.open("x", encoding="utf-8") as dest:
            json.dump(evidence, dest, ensure_ascii=False, indent=2)
    print("Passed: loopback FastAPI, worker persistence, authenticated Admin read, original integrity, rollback.")
