"""Replay the latest real responses without making provider requests."""
import asyncio
import json
from pathlib import Path

import pytest

from app.saved_message_assessment import assess_saved_message
from tests.helpers import FixtureProvider

ROOT = Path(__file__).resolve().parents[2]
RECORDINGS = {
    "FIRST-01": "first-01-simple-live.json",
    "FIRST-02": "first-02-live.json",
    "FIRST-03": "first-03-retry-1.json",
    "FIRST-04": "first-04-live.json",
}


@pytest.mark.parametrize("case_id", RECORDINGS)
def test_latest_captured_first_response_through_saved_adapter(case_id):
    form = next(case["report"] for case in json.loads(
        (ROOT / "ai-service/evaluation/first-live.json").read_text()) if case["id"] == case_id)
    captured = json.loads((ROOT / "ai-service/evaluation" / RECORDINGS[case_id]).read_text(encoding="utf-8-sig"))
    raw = json.loads(captured["returned_text"])
    provider = FixtureProvider(raw)
    request = {"request_reference": case_id, "input_version": 1, "schema_version": "1",
               "report": form, "evidence_bundle": {"items": [], "limitations": ["No monitoring supplied."]}}
    card = asyncio.run(assess_saved_message(request, provider))["assessment"]
    assert provider.payloads == [{"message": form["description"]}]
    assert card["summary"] == raw["summary"]
    assert {fact["value"] for fact in card["reported_facts"] if fact["field"] == "people"} == {
        {"FIRST-01": "4", "FIRST-02": "5", "FIRST-03": "2", "FIRST-04": "3"}[case_id]}
    assert all(quote in form["description"] for fact in card["reported_facts"] for quote in fact["excerpts"])
    assert [conflict["field"] for conflict in card["conflicts"]] == (["people"] if case_id == "FIRST-02" else [])
    if case_id == "FIRST-01":
        assert any(fact["field"] == "extra_help" and fact["value"] == "1 child" for fact in card["reported_facts"])
    if case_id == "FIRST-03":
        assert "shop M" in card["summary"] and "because" not in card["summary"]
    if case_id == "FIRST-04":
        assert "neighbor" in card["summary"] and "cannot see" in card["summary"] and "No one is hurt" in card["summary"]
        assert not any(fact["field"] == "water_level" for fact in card["reported_facts"])
        assert card["resource_recommendations"] == []
