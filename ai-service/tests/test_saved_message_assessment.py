"""Saved-request adapter checks with the provider replaced by a controlled boundary."""
import asyncio
from datetime import datetime, timedelta, timezone
import importlib.util
import json
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from app.assessment import AssessmentError, canonical_hash
from app.main import create_app
from app.saved_message_assessment import assess_saved_message
from tests.helpers import FixtureProvider

ROOT = Path(__file__).resolve().parents[2]


def fixture(case_id="FIRST-01"):
    cases = json.loads((ROOT / "ai-service/evaluation/first-live.json").read_text())
    case = next(row for row in cases if row["id"] == case_id)
    if case_id == "FIRST-01":
        output = json.loads((ROOT / "dev-mocks/first-01-corrected.json").read_text())
    else:
        output = json.loads((ROOT / "dev-mocks/first-batch-offline.json").read_text())[case_id]
    model = {"summary": output["summary"], "reported_facts": [
        {key: fact[key] for key in ("field", "value", "excerpts")} for fact in output["reported_facts"]]}
    request = {"request_reference": case_id, "input_version": 1, "schema_version": "1",
               "report": case["report"], "evidence_bundle": {"items": [], "limitations": ["No monitoring evidence."]}}
    return request, model


@pytest.mark.parametrize("case_id", ["FIRST-01", "FIRST-02", "FIRST-03", "FIRST-04"])
def test_saved_adapter_sends_minimal_monitoring_and_is_accepted_by_worker(case_id):
    request, model = fixture(case_id)
    provider = FixtureProvider(model)
    result = asyncio.run(assess_saved_message(request, provider))
    assert provider.payloads[0]["message"] == request["report"]["description"]
    assert all(item["result"] == "unavailable" for item in provider.payloads[0]["monitoring"])
    assert result["assessment"]["summary"] == model["summary"]
    assert result["assessment"]["context_assessment"] == []
    provenance = result["provenance"]
    assert provenance["extraction_contract"] == "message-evidence-v2"
    assert provenance["prompt_version"] == "sos-v2"
    assert provenance["provider_input_hash"] == canonical_hash(provider.payloads[0])
    if case_id == "FIRST-02":
        assert result["assessment"]["conflicts"][0]["field"] == "people"
        assert "5" in result["assessment"]["conflicts"][0]["description"]
        assert "3" in result["assessment"]["conflicts"][0]["description"]
    else:
        assert result["assessment"]["conflicts"] == []
    worker_path = ROOT / "scripts/ai-local-worker.py"
    spec = importlib.util.spec_from_file_location("saved_test_worker", worker_path)
    worker = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(worker)
    assert worker.validate_result(result, request) == result


def test_monitoring_snapshot_is_preserved_and_unverified_checks_are_not_sent_as_support():
    request, model = fixture()
    request["evidence_bundle"] = {
        "items": [{"id": "rain-1", "kind": "rainfall", "source": "TEST gauge",
                   "fetched_at": "2026-11-30T00:00:00Z", "value": 12.0}],
        "checks": [{"kind": "rainfall", "status": "supporting", "detail": "TEST rain near pin.", "sources": []}],
        "limitations": ["Synthetic station snapshot."]}
    provider = FixtureProvider(model)
    result = asyncio.run(assess_saved_message(request, provider))
    assert provider.payloads[0]["message"] == request["report"]["description"]
    assert all(item["result"] == "unavailable" for item in provider.payloads[0]["monitoring"])
    assert result["evidence_bundle"]["checks"] == request["evidence_bundle"]["checks"]
    assert result["provenance"]["evidence_ids"] == ["rain-1"]
    assert "Synthetic station snapshot." in result["assessment"]["limitations"]


def test_model_gets_only_classified_monitoring_and_returns_a_constrained_action():
    request, model = fixture()
    model['suggested_admin_action'] = 'contact_citizen'
    request['evidence_bundle'] = {
        'items': [{'id':'rain-1','kind':'rainfall','source':'PRIVATE STATION NAME',
                   'fetched_at':'2026-11-30T00:00:00Z','value':12.0}],
        'checks': [{'kind':'rainfall','status':'supporting','detail':'PRIVATE STATION DETAIL','sources':[],
                    'coverage': {'usable':True,'checked_at':'2026-11-30T00:00:00Z',
                      'valid_until':'2026-11-30T00:00:00Z','reason':'TEST',
                      'sources':[{'name':'PRIVATE STATION NAME','timestamp':'2026-11-29T00:00:00Z'}]}}],
        'limitations': []}
    provider = FixtureProvider(model)
    result = asyncio.run(assess_saved_message(request, provider))
    assert result['assessment']['review_action'] == 'contact_citizen'
    assert provider.payloads[0]['monitoring'][1] == {'kind':'rainfall','result':'warning'}
    assert 'PRIVATE STATION' not in str(provider.payloads[0])
    assert len(provider.payloads) == 1
    request['evidence_bundle']['checks'][0]['detail'] = 'danger threshold reached'
    danger_provider = FixtureProvider(model)
    asyncio.run(assess_saved_message(request, danger_provider))
    assert danger_provider.payloads[0]['monitoring'][1]['result'] == 'danger'
    model['suggested_admin_action'] = 'approve'
    with pytest.raises(AssessmentError):
        asyncio.run(assess_saved_message(request, FixtureProvider(model)))


@pytest.mark.parametrize(("selection", "fields"), [("Knee to waist", []), ("Above waist", ["water_level"]),
                                                  ("Not sure", [])])
def test_water_conflicts_are_computed_from_unambiguous_ranges(selection, fields):
    request, model = fixture()
    request["report"]["water_level"] = selection
    result = asyncio.run(assess_saved_message(request, FixtureProvider(model)))
    assert [row["field"] for row in result["assessment"]["conflicts"]] == fields


def client(provider):
    return TestClient(create_app(token="TEST-secret", expires_at=datetime.now(timezone.utc) + timedelta(minutes=2),
                                 provider=provider, assessment_mode="message-only"))


def test_private_http_mode_and_failure_preserve_input_without_retry():
    request, model = fixture()
    provider = FixtureProvider(model)
    assert client(provider).post("/v1/assess-sos", json=request).status_code == 401
    assert provider.payloads == []
    headers = {"Authorization": "Bearer TEST-secret"}
    response = client(provider).post("/v1/assess-sos", json=request, headers=headers)
    assert response.status_code == 200
    assert len(provider.payloads) == 1
    failing = FixtureProvider(error=AssessmentError("provider_timeout"))
    response = client(failing).post("/v1/assess-sos", json=request, headers=headers)
    assert response.status_code == 504 and len(failing.payloads) == 1
    assert request["report"]["people"] == 4
    assert client(None).post("/v1/assess-sos", json=request, headers=headers).status_code == 503


def test_invalid_input_never_reaches_provider_and_bad_configuration_fails():
    provider = FixtureProvider()
    with pytest.raises(AssessmentError, match="invalid_input"):
        asyncio.run(assess_saved_message({}, provider))
    assert provider.payloads == []
    with pytest.raises(ValueError, match="Unsupported assessment mode"):
        create_app(assessment_mode="typo")
