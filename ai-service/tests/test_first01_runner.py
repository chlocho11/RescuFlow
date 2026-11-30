import asyncio
import json

import httpx
import pytest

from evaluation.run_first01 import ENDPOINT, MODEL, SERVICE, SingleRequest, evaluate


def test_default_captures_offline_without_key():
    report = asyncio.run(evaluate())
    assert report["status"] == "offline_preflight_passed"
    assert report["attempts"] == 0 and report["cost_usd"] == "0"


@pytest.mark.parametrize("case_id", ["FIRST-02", "FIRST-03", "FIRST-04"])
def test_prepared_case_preflight_is_bounded_and_stays_offline(case_id):
    report = asyncio.run(evaluate(case_id=case_id))
    assert report["case"] == case_id and report["status"] == "offline_preflight_passed"
    assert report["attempts"] == 0 and report["cost_usd"] == "0"


@pytest.mark.parametrize("valid", [True, False])
def test_usage_survives_semantic_failure(valid):
    fixture = json.loads((SERVICE.parent / "dev-mocks/first-01-corrected.json").read_text())
    summary = fixture["summary"] if valid else "Kami 4 org trperang dlm rumah."
    facts = [{k: item[k] for k in ("field", "value", "excerpts")} for item in fixture["reported_facts"]]
    calls = []

    def respond(req):
        calls.append(req.url)
        return httpx.Response(200, json={
            "id": "resp_fixture", "object": "response", "created_at": 1, "status": "completed", "model": MODEL,
            "output": [{"id": "msg_fixture", "type": "message", "role": "assistant", "status": "completed",
                        "content": [{"type": "output_text", "annotations": [], "text": json.dumps({
                            "summary": summary, "reported_facts": facts})}]}],
            "usage": {"input_tokens": 1000, "output_tokens": 100, "total_tokens": 1100,
                      "input_tokens_details": {"cached_tokens": 200}, "output_tokens_details": {"reasoning_tokens": 0}},
        })

    result = asyncio.run(evaluate("fixture", httpx.MockTransport(respond)))
    assert len(calls) == result["attempts"] == 1
    assert result["cost_usd"] == "0.001065"
    assert json.loads(result["returned_text"])["summary"] == summary
    assert result["status"] == ("validated_pending_human_review" if valid else "invalid_output")
    assert result["duration_ms"] >= 0 and result["started_at"]
    assert len(result["request_sha256"]) == 64


def test_lost_acknowledgement_never_retried():
    calls = []

    def drop(req):
        calls.append(req.url)
        raise httpx.ReadError("lost response", request=req)

    result = asyncio.run(evaluate("fixture", httpx.MockTransport(drop)))
    assert result["attempts"] == len(calls) == 1
    assert result["status"] == "outcome_unknown" and result["cost_usd"] is None


def test_oversized_request_blocks_delivery_and_reuse():
    guard = SingleRequest("fixture", httpx.MockTransport(lambda _: pytest.fail("network call")))
    req = httpx.Request("POST", ENDPOINT, json={
        "input": json.dumps({"message": "fixture"}), "model": MODEL, "store": False,
        "instructions": "x" * 6000, "max_output_tokens": 5000})
    with pytest.raises(ValueError, match="preflight_blocked"):
        asyncio.run(guard.handle_async_request(req))
    with pytest.raises(RuntimeError, match="single_request_limit"):
        asyncio.run(guard.handle_async_request(req))
    assert guard.report["attempts"] == 0
