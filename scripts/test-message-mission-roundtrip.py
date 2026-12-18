"""Offline synthetic worker -> priority -> Admin approval -> reviewed mission guidance."""
import argparse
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


CASES = [
    ("high", "We are trapped by floodwater.",
     [("emergency", "Trapped by floodwater", "We are trapped by floodwater")]),
    ("medium", "We need evacuation assistance. We have a safe place to wait.",
     [("emergency", "Evacuation assistance", "We need evacuation assistance"),
      ("situation", "We have a safe place to wait", "We have a safe place to wait")]),
    ("low", "We are safe. We need nonurgent supplies.",
     [("situation", "We are safe", "We are safe"),
      ("situation", "We need nonurgent supplies", "We need nonurgent supplies")]),
    ("unassessed", "Tolong cepat.",
     [("emergency", "Help urgently", "Tolong cepat")]),
]


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def act_as(db, uid):
    db.execute("select set_config('request.jwt.claims',%s,true)", (json.dumps({
        "sub": uid, "aud": "rescuflow", "iss": "https://securetoken.google.com/rescuflow",
        "email_verified": True,
    }),))


def denied(db, sql, params):
    try:
        with db.transaction():
            db.execute(sql, params).fetchone()
    except psycopg.errors.InsufficientPrivilege:
        return
    raise AssertionError("Unauthorised mission guidance access was permitted")


def run():
    helper = load_module("mission_review_helper", ROOT / "scripts/test-ai-review-roundtrip.py")
    worker = load_module("mission_review_worker", ROOT / "scripts/ai-local-worker.py")
    database = worker.validate_local_dsn(os.environ["AI_LOCAL_DATABASE_URL"])
    results = []
    high_case = None
    references = []
    with psycopg.connect(**database, autocommit=True, connect_timeout=5) as db:
        with db.transaction(force_rollback=True), helper.synthetic_monitoring_root(worker):
            suffix = str(uuid.uuid4())
            reviewer, volunteer, outsider, citizen = [
                f"TEST-ONLY-mission-{name}-{suffix}"
                for name in ("reviewer", "volunteer", "other", "citizen")
            ]
            db.execute("insert into public.sos_reviewers(firebase_uid) values(%s)", (reviewer,))
            for uid in (volunteer, outsider):
                db.execute("insert into public.volunteer_applications"
                           "(firebase_uid,profile_data,application_status,submission_attempt_id,document_paths) "
                           "values(%s,'{}','approved',gen_random_uuid(),'{}')", (uid,))
            for level, description, facts in CASES:
                reference = uuid.uuid4()
                references.append(reference)
                original = {
                    "description": "TEST ONLY - " + description, "people": 2,
                    "emergency": "Evacuation help", "waterLevel": "Not sure",
                    "extraHelp": [], "reportedUrgency": None,
                    "location": {"confirmed": True, "address": "TEST ONLY Klang",
                                 "point": {"lat": 3.041582, "lng": 101.442338}},
                }
                generated = {
                    "summary": "Please help quickly." if level == "unassessed" else description,
                    "reported_facts": [
                        {"field": field, "value": value, "excerpts": [excerpt]}
                        for field, value, excerpt in facts
                    ],
                }
                provider = FixtureProvider(generated)
                db.execute("insert into public.citizen_sos_requests"
                           "(sos_id,citizen_firebase_uid,submission_key,original_report_data) values(%s,%s,%s,%s)",
                           (reference, citizen, uuid.uuid4(), Jsonb(original)))
                store = worker.PostgresStore(db)
                store.enqueue(str(reference), cache_candidates=[])
                with helper.local_service(provider, assessment_mode="message-only") as (url, token):
                    outcome = worker.run_once(store, [str(reference)], token, worker.http_transport(url))
                    assert outcome["state"] == "succeeded", outcome
                    assert worker.run_once(store, [str(reference)], token, worker.http_transport(url)) == {"state": "idle"}
                assert provider.payloads == [{"message": original["description"]}]
                db.execute("set local role authenticated")
                act_as(db, reviewer)
                priority = db.execute("select public.priority_level(r) from public.citizen_sos_requests r "
                                      "where sos_id=%s", (reference,)).fetchone()[0]
                assert priority == level, (level, priority)
                saved = db.execute("select public.get_sos_ai_assessment(%s)", (reference,)).fetchone()[0]
                resources = saved["assessment"]["resource_recommendations"]
                if level == "high":
                    assert any(item["resource"] == "Water rescue team" for item in resources), resources
                assert all(item["confirmation_needed"] for item in resources)
                db.execute("select public.review_citizen_sos_with_priority(%s,'approved','TEST ONLY approval')",
                           (reference,))
                act_as(db, volunteer)
                db.execute("select public.accept_sos_mission(%s)", (reference,))
                # Acceptance is idempotent for its current assignee.
                db.execute("select public.accept_sos_mission(%s)", (reference,))
                assert db.execute("select public.get_mission_ai_resources(%s)", (reference,)).fetchone()[0]["state"] == "unavailable"
                denied(db, "select public.get_sos_ai_assessment(%s)", (reference,))
                denied(db, "select public.review_sos_ai_resources(%s,'forged')", (saved["assessment_id"],))
                for uid in (outsider, citizen):
                    act_as(db, uid)
                    denied(db, "select public.get_mission_ai_resources(%s)", (reference,))
                act_as(db, reviewer)
                review = db.execute("select public.review_sos_ai_resources(%s,'TEST ONLY reviewed preparation')",
                                    (saved["assessment_id"],)).fetchone()[0]
                assert review["resources_reviewed"] is True
                reviewed_saved = db.execute("select public.get_sos_ai_assessment(%s)", (reference,)).fetchone()[0]
                act_as(db, volunteer)
                guidance = db.execute("select public.get_mission_ai_resources(%s)", (reference,)).fetchone()[0]
                assert guidance["state"] == "succeeded" and guidance["resources"] == resources
                assert not any(key in guidance for key in ("assessment", "report", "summary", "provenance"))
                assert guidance["reviewed_at"] and guidance["generated_at"]
                if level == "high":
                    high_case = {"original": original, "assessment": reviewed_saved,
                                 "volunteer_guidance": guidance}
                act_as(db, outsider)
                denied(db, "select public.get_mission_ai_resources(%s)", (reference,))
                db.execute("reset role")
                assert db.execute("select original_report_data from public.citizen_sos_requests where sos_id=%s",
                                  (reference,)).fetchone()[0] == original
                results.append({"priority": level, "resource_count": len(resources),
                                "assignment": "verified", "guidance_review": "verified"})
        assert not db.execute("select exists(select 1 from public.citizen_sos_requests "
                              "where sos_id=any(%s::uuid[]))", (references,)).fetchone()[0]
    return {"cases": results, "high_case": high_case, "records": "rolled_back", "provider_calls": 0}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Optional new synthetic verification result file")
    args = parser.parse_args()
    results = run()
    if args.output:
        with args.output.open("x", encoding="utf-8") as target:
            json.dump(results, target, indent=2)
    print(json.dumps({"passed": results["cases"], "records": results["records"], "provider_calls": 0}, indent=2))
