import asyncio
import json
from pathlib import Path

import pytest

from app.assessment import AssessmentError
from app.message_extraction import assess_message
from tests.helpers import FixtureProvider


ROOT = Path(__file__).resolve().parents[2]


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def model_projection(assessment):
    return {"summary": assessment["summary"], "reported_facts": [
        {k: fact[k] for k in ("field", "value", "excerpts")} for fact in assessment["reported_facts"]]}


def message():
    return next(row["report"]["description"] for row in read("ai-service/evaluation/first-live.json")
                if row["id"] == "FIRST-01")


def test_saved_intake_live_combined_total_and_included_child_replay():
    recorded=read('docs/reports/evidence/2026-11-30-intake-activation/live-result.json')
    raw=json.loads(recorded['provider']['returned_text'])
    result=asyncio.run(assess_message(recorded['original']['description'],FixtureProvider(raw)))['assessment']
    assert result['summary']==raw['summary']
    assert [(f['field'],f['value']) for f in result['reported_facts']]==[
        ('people','4'),('extra_help','1 child'),('water_level','knee-deep')]


@pytest.mark.parametrize('change',['missing_group_quote','unsupported_child','excluded_child'])
def test_combined_people_fact_cannot_invent_total_or_child_membership(change):
    recorded=read('docs/reports/evidence/2026-11-30-intake-activation/live-result.json')
    raw=json.loads(recorded['provider']['returned_text'])
    description=recorded['original']['description']
    if change=='missing_group_quote': raw['reported_facts'][0]['excerpts']=['One kid with us']
    if change=='unsupported_child': raw['reported_facts'][0]['value']='4 people total, including 2 children'
    if change=='excluded_child': description=description.replace('One kid with us','One kid nearby, not with us')
    with pytest.raises(AssessmentError,match='invalid_output'):
        asyncio.run(assess_message(description,FixtureProvider(raw)))


def test_simplified_live_output_replay():
    raw = json.loads(read("ai-service/evaluation/first-01-simple-live.json")["returned_text"])
    card = asyncio.run(assess_message(message(), FixtureProvider(raw)))["assessment"]
    assert card["summary"] == raw["summary"]
    assert [(f["field"], f["value"]) for f in card["reported_facts"]] == [
        ("people", "4"), ("water_level", "knee-deep"), ("extra_help", "1 child"),
        ("situation", "trapped inside a house")]
    assert card == read("dev-mocks/first-01-simple-replay.json")
    with pytest.raises(AssessmentError, match="invalid_output"):
        asyncio.run(assess_message(message().replace("One kid with us", "There is no One kid with us"),
                                   FixtureProvider(raw)))


def test_message_only_request_and_card_shape():
    corrected = read("dev-mocks/first-01-corrected.json")
    provider = FixtureProvider(model_projection(corrected))
    result = asyncio.run(assess_message(message(), provider))
    assert provider.payloads == [{"message": message()}]
    assert result["assessment"] == corrected
    assert result["provenance"]["prompt_version"] == "message-extraction-v1"


def test_first03_rejects_introduced_cause_and_accepts_independent_uncertainties():
    description = next(case["report"]["description"] for case in read("ai-service/evaluation/first-live.json")
                       if case["id"] == "FIRST-03")
    raw = json.loads(read("ai-service/evaluation/first-03-live.json")["returned_text"])
    with pytest.raises(AssessmentError, match="invalid_output"):
        asyncio.run(assess_message(description, FixtureProvider(raw)))
    raw["summary"] = "Two people are waiting in front of shop M. They cannot tell how deep the water is. The signboard is blurry."
    assert asyncio.run(assess_message(description, FixtureProvider(raw)))["assessment"]["summary"] == raw["summary"]
    description += " They cannot read the depth because the signboard is blurry."
    raw["summary"] = "Two people are waiting in front of shop M. They cannot read the depth because the signboard is blurry."
    assert asyncio.run(assess_message(description, FixtureProvider(raw)))["assessment"]["summary"] == raw["summary"]


def test_first03_retry_unwraps_only_quotes_around_exact_source_fragments():
    description = next(case["report"]["description"] for case in read("ai-service/evaluation/first-live.json")
                       if case["id"] == "FIRST-03")
    raw = json.loads(read("ai-service/evaluation/first-03-retry-1.json")["returned_text"])
    result = asyncio.run(assess_message(description, FixtureProvider(raw)))["assessment"]
    assert result["summary"] == raw["summary"]
    assert all(quote in description for fact in result["reported_facts"] for quote in fact["excerpts"])
    raw["reported_facts"][0]["excerpts"] = ['"Three people"']
    with pytest.raises(AssessmentError, match="invalid_output"):
        asyncio.run(assess_message(description, FixtureProvider(raw)))


@pytest.mark.parametrize("fault", ["entire_rerun", "copied_summary", "untranslated_depth", "model_conflict", "unsupported_excerpt"])
def test_failed_rerun_and_independent_faults(fault):
    rerun = read("ai-service/evaluation/first-01-failed-rerun.json")
    response = model_projection(read("dev-mocks/first-01-corrected.json"))
    depth = next(item for item in response["reported_facts"] if item["field"] == "water_level")
    if fault == "entire_rerun":
        response = rerun
    elif fault == "copied_summary":
        response["summary"] = rerun["summary"]
    elif fault == "untranslated_depth":
        depth["value"] = next(item["value"] for item in rerun["reported_facts"] if item["field"] == "water_level")
    elif fault == "model_conflict":
        response["conflicts"] = rerun["conflicts"]
    else:
        depth["excerpts"] = ["Knee to waist"]
    with pytest.raises(AssessmentError, match="invalid_output"):
        asyncio.run(assess_message(message(), FixtureProvider(response)))
