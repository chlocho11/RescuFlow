import asyncio
import json
from pathlib import Path

import pytest

from app.assessment import AssessmentError, identifier_number_tokens, numeric_tokens
from app.message_extraction import assess_message
from app.saved_message_assessment import assess_saved_message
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


def address_cleanup():
    return {
        'summary':'We are at house No. 42. It is raining heavily, but we are safe and the water level is not high.',
        'reported_facts':[
            {'field':'location_clue','value':'house No. 42','excerpts':['rumah no42']},
            {'field':'situation','value':'heavy rain','excerpts':['hujan lebat']},
            {'field':'situation','value':'safe','excerpts':['but safe']},
            {'field':'water_level','value':'not high','excerpts':['water lvl not high']},
        ],
    }


def test_attached_house_identifier_can_be_cleaned_without_inventing_people():
    raw=address_cleanup()
    result=asyncio.run(assess_message('Kami dkt rumah no42, hujan lebat, but safe, water lvl not high',
        FixtureProvider(raw)))['assessment']
    assert result['summary']==raw['summary']
    assert not any(fact['field']=='people' for fact in result['reported_facts'])


@pytest.mark.parametrize('identifier', ['no42', 'No.42', 'number42', 'nombor42', 'unit42', 'lot42', '#42'])
def test_supported_attached_location_identifiers_preserve_their_digits(identifier):
    assert identifier_number_tokens(identifier) == {'42'}
    assert numeric_tokens(identifier) == {'42'}


def test_saved_form_count_stays_separate_from_house_identifier_and_qualitative_depth():
    request = {
        'request_reference': 'TEST-ONLY-HOUSE-42', 'input_version': 1, 'schema_version': '1',
        'report': {'description': 'Kami dkt rumah no42, hujan lebat, but safe, water lvl not high',
                   'people': 3, 'water_level': 'Ankle deep', 'emergency': 'Evacuation help',
                   'extra_help': [], 'reported_urgency': 'Low'},
        'evidence_bundle': {'items': [], 'limitations': []},
    }
    provider = FixtureProvider(address_cleanup())
    card = asyncio.run(assess_saved_message(request, provider))['assessment']
    assert provider.payloads[0]['message'] == request['report']['description']
    assert all(item['result'] == 'unavailable' for item in provider.payloads[0]['monitoring'])
    assert not any(fact['field'] == 'people' for fact in card['reported_facts'])
    assert [fact['value'] for fact in card['reported_facts'] if fact['field'] == 'water_level'] == ['not high']
    assert card['conflicts'] == []


def test_house_number_can_equal_an_explicit_people_count():
    raw = address_cleanup()
    raw['summary'] += ' There are 42 people.'
    raw['reported_facts'].append({'field': 'people', 'value': '42', 'excerpts': ['42 people']})
    result = asyncio.run(assess_message(
        'Kami dkt rumah no42, hujan lebat, but safe, water lvl not high. 42 people',
        FixtureProvider(raw)))['assessment']
    assert any(fact['field'] == 'people' and fact['value'] == '42' for fact in result['reported_facts'])


@pytest.mark.parametrize('fault',['people_fact','people_summary','wrong_identifier'])
def test_house_identifier_is_not_a_victim_count_or_permission_to_change_numbers(fault):
    raw=address_cleanup()
    if fault=='people_fact':
        raw['reported_facts'].append({'field':'people','value':'42','excerpts':['rumah no42']})
        raw['summary']+=' There are 42 people.'
    elif fault=='people_summary':raw['summary']+=' There are 42 people.'
    else:raw['summary']=raw['summary'].replace('42','43')
    with pytest.raises(AssessmentError):
        asyncio.run(assess_message('Kami dkt rumah no42, hujan lebat, but safe, water lvl not high',FixtureProvider(raw)))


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

@pytest.mark.parametrize("source", ["我们被困，因为水到膝盖", "我們被困，因為水到膝蓋", "Kami terperangkap sbb air sampai lutut"])
def test_explicit_multilingual_cause_can_be_cleaned_to_english(source):
    raw={"summary":"We are trapped because the water is knee-deep.","reported_facts":[]}
    result=asyncio.run(assess_message(source,FixtureProvider(raw)))
    assert result["assessment"]["summary"]==raw["summary"]


def test_mixed_language_cobra_report_cleans_without_inventing_bite_or_victim_count():
    source='eh 要帮助 got snake in water its cobra'
    raw={'summary':'I need help. There is a snake in the water. It is a cobra.','reported_facts':[
        {'field':'situation','value':'A cobra is in the water','excerpts':['got snake in water its cobra']},
    ]}
    result=asyncio.run(assess_message(source,FixtureProvider(raw)))['assessment']
    assert result['summary']==raw['summary']
    assert not any(fact['field'] in ('people','water_level') for fact in result['reported_facts'])
