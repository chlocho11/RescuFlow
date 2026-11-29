"""Preparation options retain direct source support and require Admin review."""
import json
from pathlib import Path

import pytest

from app.preparation import preparation_suggestions
from app.assessment import validate_assessment
from app.contracts import AssessmentRequest

ROOT = Path(__file__).resolve().parents[2]


def fixture(case):
    reports = json.loads((ROOT / "ai-service/evaluation/first-live.json").read_text())
    description = next(row["report"]["description"] for row in reports if row["id"] == case)
    if case == "FIRST-01":
        assessment = json.loads((ROOT / "dev-mocks/first-01-simple-replay.json").read_text())
    else:
        assessment = json.loads((ROOT / "dev-mocks/first-batch-offline.json").read_text())[case]
    return description, assessment["reported_facts"]


@pytest.mark.parametrize(("case", "resources"), [
    ("FIRST-01", ["Water rescue team"]),
    ("FIRST-02", ["Mobility assistance", "Evacuation transport"]),
    ("FIRST-03", []),
    ("FIRST-04", []),
])
def test_prepared_examples_have_only_source_backed_options(case, resources):
    description, facts = fixture(case)
    result = preparation_suggestions(description, facts)
    assert [row["resource"] for row in result] == resources
    for row in result:
        assert row["confirmation_needed"] is True
        assert row["evidence_ids"] == ["report:description"]
        assert all(quote in description for quote in row["excerpts"])


def fact(quote):
    return [{"field": "situation", "value": "Controlled interpretation",
             "evidence_ids": ["report:description"], "excerpts": [quote]}]


@pytest.mark.parametrize("description", [
    "We are not trapped by floodwater.",
    "Yesterday we were trapped by floodwater.",
    "A neighbour says we are trapped by floodwater.",
    "If we are trapped by floodwater, send help.",
    "We might need evacuation assistance.",
    "Nenek tidak susah jln.",
    "We do not need evacuation.",
    "They said, need evac.",
    "This was yesterday. We are trapped by floodwater.",
    "We are trapped by floodwater. We are not trapped now.",
    "We need evacuation assistance. We do not need evacuation now.",
    "We are trapped by floodwater. We are safe now.",
    "We are trapped by floodwater. Kami tak terperangkap sekarang.",
    "We are trapped by floodwater. Kami tidak terperangkap sekarang.",
    "We are trapped by floodwater. Bukan rumah kami.",
    "We are trapped by floodwater. I am not sure.",
])
def test_qualified_or_negated_reports_leave_preparation_manual(description):
    assert preparation_suggestions(description, fact(description)) == []


def test_direct_support_must_be_bound_to_a_validated_fact():
    description = "We are trapped by floodwater."
    assert preparation_suggestions(description, []) == []
    bad = fact("We are trapped by floodwater")
    bad[0]["evidence_ids"] = ["rain-1"]
    assert preparation_suggestions(description, bad) == []
    assert preparation_suggestions(description, fact("An unsupported quote")) == []


def test_resource_options_are_deduplicated_and_never_add_quantities():
    description = "We need evacuation assistance. We need evacuation assistance."
    result = preparation_suggestions(description, fact("We need evacuation assistance"))
    assert len(result) == 1
    assert result[0]["resource"] == "Evacuation transport"
    assert result[0]["reason"] == "The message requests evacuation assistance."


@pytest.mark.parametrize("case", ["FIRST-01", "FIRST-02"])
def test_options_pass_the_saved_assessment_semantic_contract(case):
    description, facts = fixture(case)
    path = "dev-mocks/first-01-simple-replay.json" if case == "FIRST-01" else "dev-mocks/first-batch-offline.json"
    data = json.loads((ROOT / path).read_text())
    assessment = data if case == "FIRST-01" else data[case]
    assessment["resource_recommendations"] = preparation_suggestions(description, facts)
    request = AssessmentRequest.model_validate({
        "request_reference": "TEST-source-preparation", "input_version": 1, "schema_version": "1",
        "report": {"description": description, "people": None, "emergency": None,
                   "water_level": None, "reported_urgency": None, "extra_help": []},
        "evidence_bundle": {"items": [], "limitations": ["No current monitoring evidence."]},
    })
    validated = validate_assessment(assessment, request)
    assert validated.resource_recommendations
