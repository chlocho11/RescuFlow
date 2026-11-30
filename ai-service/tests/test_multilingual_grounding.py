"""Offline source-grounding regressions for Chinese counts and Malaysian shorthand."""
import asyncio

import pytest

from app.assessment import AssessmentError, chinese_count, numeric_tokens
from app.message_extraction import assess_message
from tests.helpers import FixtureProvider


def extract(description, summary, facts):
    return asyncio.run(assess_message("TEST ONLY - " + description,
                                    FixtureProvider({"summary": summary, "reported_facts": facts})))["assessment"]


def fact(field, value, excerpt):
    return {"field": field, "value": value, "excerpts": [excerpt]}


@pytest.mark.parametrize(("phrase", "number"), [
    ("3人", "3"), ("三个人", "3"), ("十二人", "12"), ("二十人", "20"),
    ("两百人", "200"), ("一百零三人", "103"), ("三百二十一人", "321"), ("一千人", "1000"),
    ("3org", "3"), ("3ppl", "3"), ("3 org", "3"), ("tiga orang", "3"),
])
def test_explicit_person_counts_are_preserved(phrase, number):
    result = extract("这里有" + phrase, number + " people need help.", [fact("people", number, phrase)])
    assert result["reported_facts"][0]["value"] == number


def test_chinese_subgroup_remains_within_the_reported_total():
    result = extract("我们有3人，包括1孩。", "Three people need help, including one child.",
                     [fact("people", "3", "3人"), fact("extra_help", "1 child", "1孩")])
    assert [item["value"] for item in result["reported_facts"] if item["field"] == "people"] == ["3"]


def test_no_one_is_an_absence_statement_without_a_numeric_claim():
    assert numeric_tokens("No one is hurt.") == set()
    result = extract("没有人受伤。", "No one is hurt.", [fact("situation", "No one is hurt", "没有人受伤")])
    assert result["summary"] == "No one is hurt."


@pytest.mark.parametrize("phrase", ["水到膝盖", "水到膝蓋"])
def test_chinese_depth_is_grounded_in_the_original_excerpt(phrase):
    result = extract(phrase, "The water is knee-deep.", [fact("water_level", "Knee-deep", phrase)])
    assert result["reported_facts"][0]["value"] == "Knee-deep"
    with pytest.raises(AssessmentError, match="invalid_output"):
        extract(phrase, "The water is waist-deep.", [fact("water_level", "Waist-deep", phrase)])


def test_proper_chinese_landmark_is_retained_in_english_output():
    result = extract("我们三个人在中华小学等救援。", "Three people need help near 中华小学.",
                     [fact("people", "3", "三个人"), fact("location_clue", "中华小学", "中华小学")])
    assert "中华小学" in result["summary"]


@pytest.mark.parametrize(("summary", "value"), [
    ("水到膝盖，请帮忙。", "水到膝盖"),
    ("The water is knee-deep.", "膝盖"),
])
def test_chinese_rescue_prose_is_not_accepted_as_clean_english(summary, value):
    with pytest.raises(AssessmentError, match="invalid_output"):
        extract("水到膝盖，请帮忙。", summary, [fact("water_level", value, "水到膝盖")])


@pytest.mark.parametrize("number", ["一百百三", "十十", "二三", "一千一", "一百三", "零十"])
def test_malformed_or_ambiguous_written_numbers_remain_unknown(number):
    assert chinese_count(number) is None
    with pytest.raises(AssessmentError, match="invalid_output"):
        extract(number + "人等救援。", "13 people need help.", [fact("people", "13", number + "人")])


def test_invented_person_count_is_rejected():
    with pytest.raises(AssessmentError, match="invalid_output"):
        extract("我们三个人等救援。", "Four people need help.", [fact("people", "4", "三个人")])


@pytest.mark.parametrize(("phrase", "english", "number"), [
    ("十一人", "Eleven", "11"), ("十二人", "Twelve", "12"), ("二十人", "Twenty", "20"),
    ("二十一人", "Twenty-one", "21"), ("三十二人", "Thirty two", "32"),
])
def test_english_count_rendering_matches_chinese_source(phrase, english, number):
    result = extract(phrase + "等救援。", english + " people need help.",
                     [fact("people", number, phrase)])
    assert result["reported_facts"][0]["value"] == number
