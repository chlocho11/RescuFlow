"""Adapt message extraction to the saved-SOS review contract."""
import json
import re

from pydantic import ValidationError

from app.assessment import AssessmentError, PROMPT_VERSION, canonical_hash, redact, validate_assessment
from app.contracts import AssessmentRequest
from app.message_extraction import assess_message
from app.urgency import supported_urgency_facts
from app.preparation import preparation_suggestions
from app.diagnostics import log_failure


def water_range(value):
    normalized = re.sub(r"[-\s]+", " ", value.strip().lower())
    return {
        "ankle": (1, 1), "ankle deep": (1, 1),
        "knee": (2, 2), "knee deep": (2, 2), "knee to waist": (2, 3),
        "waist": (3, 3), "waist deep": (3, 3),
        "above waist": (4, float("inf")), "chest deep": (4, 4), "neck deep": (5, 5),
    }.get(normalized)


def compare_selections(assessment, report):
    """Produce conflicts from saved selections, keeping quoted facts intact."""
    conflicts = []
    for fact in assessment["reported_facts"]:
        description = None
        if fact["field"] == "people" and report.people is not None and int(fact["value"]) != report.people:
            description = f'The message reports {fact["value"]} people. The selected count is {report.people}.'
        if fact["field"] == "water_level" and report.water_level:
            message_range = water_range(fact["value"])
            selected_range = water_range(report.water_level)
            if (message_range and selected_range and
                    (message_range[1] < selected_range[0] or message_range[0] > selected_range[1])):
                description = f'The message reports {fact["value"]}. The form selection is {report.water_level}.'
        if description:
            conflicts.append({"field": fact["field"], "description": description,
                              "evidence_ids": fact["evidence_ids"], "excerpts": fact["excerpts"]})
    assessment["conflicts"] = conflicts


async def assess_saved_message(data, provider):
    try:
        request = AssessmentRequest.model_validate_json(json.dumps(data))
    except (ValidationError, ValueError, TypeError):
        raise AssessmentError("invalid_input") from None
    result = await assess_message(request.report.description, provider)
    assessment = result["assessment"]
    assessment["reported_facts"].extend(supported_urgency_facts(request.report.description))
    assessment["resource_recommendations"] = preparation_suggestions(
        request.report.description, assessment["reported_facts"])
    compare_selections(assessment, request.report)
    assessment["limitations"] = list(request.evidence_bundle.limitations)
    if request.evidence_bundle.items:
        assessment["limitations"].append("Monitoring evidence is retained for Admin review. The model processes only the SOS message.")
    elif not assessment["limitations"]:
        assessment["limitations"] = ["No current monitoring evidence."]
    request.report.description = redact(request.report.description)
    try:
        validate_assessment(assessment, request)
    except (ValidationError, ValueError, TypeError) as exc:
        log_failure("saved_validation", exc)
        raise AssessmentError("invalid_output") from None

    minimized = request.model_dump(mode="json", exclude={"request_reference", "input_version", "schema_version"})
    minimized["evidence_bundle"].pop("checks", None)
    provenance = result["provenance"]
    provenance.update(provider_input_hash=provenance["input_hash"],
                      extraction_contract=provenance["prompt_version"],
                      prompt_version=PROMPT_VERSION, input_hash=canonical_hash(minimized),
                      evidence_ids=[item.id for item in request.evidence_bundle.items])
    return {"assessment": assessment, "provenance": provenance,
            "evidence_bundle": request.evidence_bundle.model_dump(mode="json")}
