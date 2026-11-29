"""Source-bound subgroup handling must never create an additional total."""
import asyncio
import json
from pathlib import Path
import pytest

from app.message_extraction import assess_message
from tests.helpers import FixtureProvider

ROOT = Path(__file__).resolve().parents[2]


@pytest.mark.parametrize("value", ["1", "1 people", "1 child"])
def test_decimal_child_mislabel_does_not_become_another_group_total(value):
    raw = json.loads(json.loads((ROOT / "ai-service/evaluation/first-01-simple-live.json")
                              .read_text(encoding="utf-8-sig"))["returned_text"])
    child = next(fact for fact in raw["reported_facts"] if fact["value"] == "1 child")
    child["value"] = value
    message = json.loads((ROOT / "ai-service/evaluation/first-live.json").read_text())[0]["report"]["description"]
    result = asyncio.run(assess_message(message, FixtureProvider(raw)))["assessment"]
    assert [fact["value"] for fact in result["reported_facts"] if fact["field"] == "people"] == ["4"]
    assert [fact["value"] for fact in result["reported_facts"] if fact["field"] == "extra_help"] == ["1 child"]
