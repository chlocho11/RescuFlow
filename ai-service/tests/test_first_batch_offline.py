"""Exercise prepared SOS cases through the message-only adapter using offline examples."""
import asyncio
import json
from pathlib import Path

import pytest

from app.message_extraction import assess_message
from tests.helpers import FixtureProvider


CASES = {
    case["id"]: case["report"]
    for case in json.loads((Path(__file__).resolve().parents[1] / "evaluation" / "first-live.json").read_text("utf-8"))
}


@pytest.mark.parametrize(("case_id", "summary", "facts"), [
    ("FIRST-02", "Please help. Five people are upstairs. Grandmother has difficulty walking. We need evacuation.", [
        ("people", "5", "5ppl"), ("location_clue", "Upstairs", "tingkat atas"),
        ("extra_help", "Grandmother has difficulty walking", "Nenek susah jln"), ("emergency", "Evacuation", "Need evac"),
    ]),
    ("FIRST-03", "Two people are waiting in front of shop M. We cannot tell how deep the water is. The sign is unclear.", [
        ("people", "2", "Dua org"), ("location_clue", "In front of shop M", "dpn kedai M"),
        ("water_level", "Unknown", "Cant tell how deep"),
    ]),
    ("FIRST-04", "There are three of us. A neighbour says the water outside is rising, but I cannot see it from here. No one is hurt.", [
        ("people", "3", "Kami 3 org"),
        ("situation", "A neighbour reports rising water outside. The reporter cannot see it.",
         "Jiran msg air luar naik, tapi sy tak nampak dari sini"),
        ("situation", "No one is hurt", "No one hurt"),
    ]),
])
def test_controlled_message_only_batch(case_id, summary, facts):
    report = CASES[case_id]
    description = report["description"]
    extracted = [{"field": field, "value": value, "excerpts": [excerpt]} for field, value, excerpt in facts]
    provider = FixtureProvider({"summary": summary, "reported_facts": extracted})
    result = asyncio.run(assess_message(description, provider))["assessment"]

    assert provider.payloads == [{"message": description}]
    assert result["summary"] == summary
    assert result["reported_facts"] == [{**fact, "evidence_ids": ["report:description"]} for fact in extracted]
    assert result["context_assessment"] == []  # Secondhand observations stay in the message facts.
    assert result["conflicts"] == []  # App compares form selections separately after extraction.
    if case_id == "FIRST-02":
        assert report["people"] == 3
        assert next(f["value"] for f in result["reported_facts"] if f["field"] == "people") == "5"
