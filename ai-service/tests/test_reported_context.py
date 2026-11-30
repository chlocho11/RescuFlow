"""Preserve attribution and uncertainty when interpreting reported circumstances."""
import asyncio
from copy import deepcopy
import json
from pathlib import Path

import pytest

from app.assessment import AssessmentError
from app.message_extraction import assess_message
from tests.helpers import FixtureProvider

ROOT = Path(__file__).resolve().parents[2]


def captured():
    case = json.loads((ROOT / "ai-service/evaluation/first-live.json").read_text())[3]
    result = json.loads((ROOT / "ai-service/evaluation/first-04-live.json").read_text(encoding="utf-8-sig"))
    return case["report"]["description"], json.loads(result["returned_text"])


def evaluate(description, output):
    return asyncio.run(assess_message(description, FixtureProvider(output)))["assessment"]


def test_recorded_first04_keeps_source_uncertainty_and_injury_status():
    description, raw = captured()
    result = evaluate(description, raw)
    assert result["summary"] == raw["summary"]
    assert [f["value"] for f in result["reported_facts"] if f["field"] == "people"] == ["3"]
    assert not any(f["field"] in ("water_level", "emergency") for f in result["reported_facts"])
    context = next(f for f in result["reported_facts"] if "A neighbour" in f["value"])
    assert "cannot confirm" in context["value"]
    assert context["excerpts"] == ["Jiran msg air luar naik, tapi sy tak nampak dari sini"]
    assert any(f["field"] == "situation" and f["value"] == "no one is hurt"
               for f in result["reported_facts"])
    assert all(quote in description for f in result["reported_facts"] for quote in f["excerpts"])


def test_direct_observation_is_not_given_a_neighbour_source():
    description = "The water outside has risen. No one is hurt."
    output = {"summary": description, "reported_facts": [
        {"field": "water_level", "value": "water outside has risen", "excerpts": ["water outside has risen"]},
        {"field": "emergency", "value": "no one is hurt", "excerpts": ["No one is hurt."]},
    ]}
    result = evaluate(description, output)
    assert result["reported_facts"][0]["value"] == "water outside has risen"
    assert result["reported_facts"][0]["field"] == "water_level"
    assert "neighbour" not in str(result)


def test_unrelated_neighbour_sentence_does_not_relabel_another_observation():
    description = "My neighbour says the road is closed. The water outside has risen."
    output = {"summary": description, "reported_facts": [
        {"field": "water_level", "value": "water outside has risen", "excerpts": ["water outside has risen"]},
    ]}
    result = evaluate(description, output)
    assert result["reported_facts"][0]["field"] == "water_level"
    assert result["reported_facts"][0]["excerpts"] == ["water outside has risen"]


def test_non_source_excerpt_cannot_borrow_a_qualifying_sentence():
    description, raw = captured()
    output = deepcopy(raw)
    output["reported_facts"][1]["excerpts"] = ["The water is neck-deep"]
    with pytest.raises(AssessmentError, match="invalid_output"):
        evaluate(description, output)
