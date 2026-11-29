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
EXAMPLES = json.loads((Path(__file__).resolve().parents[2] / "dev-mocks" /
                       "first-batch-offline.json").read_text("utf-8"))


@pytest.mark.parametrize("case_id", ["FIRST-02", "FIRST-03", "FIRST-04"])
def test_controlled_message_only_batch(case_id):
    report = CASES[case_id]
    description = report["description"]
    example = EXAMPLES[case_id]
    extracted = [{key: fact[key] for key in ("field", "value", "excerpts")}
                 for fact in example["reported_facts"]]
    provider = FixtureProvider({"summary": example["summary"], "reported_facts": extracted})
    result = asyncio.run(assess_message(description, provider))["assessment"]

    assert provider.payloads == [{"message": description}]
    assert result == example
    assert result["reported_facts"] == [{**fact, "evidence_ids": ["report:description"]} for fact in extracted]
    assert result["context_assessment"] == []  # Secondhand observations stay in the message facts.
    assert result["conflicts"] == []  # App compares form selections separately after extraction.
    if case_id == "FIRST-02":
        assert report["people"] == 3
        assert next(f["value"] for f in result["reported_facts"] if f["field"] == "people") == "5"
