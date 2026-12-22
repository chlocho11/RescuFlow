from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, AwareDatetime, model_serializer, field_validator

Text = Annotated[str, Field(min_length=1, max_length=1200)]
Short = Annotated[str, Field(min_length=1, max_length=160)]
Texts = Annotated[list[Text], Field(max_length=20)]
Ids = Annotated[list[Short], Field(min_length=1, max_length=20)]


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Report(StrictModel):
    emergency: Short | None
    water_level: Short | None
    reported_urgency: Short | None
    people: Annotated[int, Field(ge=1, le=1000)] | None
    extra_help: Annotated[list[Short], Field(max_length=20)]
    description: Annotated[str, Field(min_length=1, max_length=6000)]

    @field_validator('reported_urgency', mode='before')
    @classmethod
    def blank_optional_urgency(cls, value):
        # The Citizen form persists an unselected optional choice as "".
        # Preserve the original record; its AI representation is unknown.
        return None if value == '' else value


class EvidenceItem(StrictModel):
    id: Short
    kind: Literal["rainfall", "river_level", "forecast", "warning"]
    source: Short
    observed_at: AwareDatetime | None = None
    issued_at: AwareDatetime | None = None
    fetched_at: AwareDatetime
    valid_until: AwareDatetime | None = None
    value: Text | float | None = None
    unit: Short | None = None
    scope: Short | None = None
    historical: bool = False


class CoverageSource(StrictModel):
    name: Text
    timestamp: AwareDatetime


class EvidenceCoverage(StrictModel):
    usable: bool
    checked_at: AwareDatetime
    valid_until: AwareDatetime
    reason: Text
    sources: Annotated[list[CoverageSource], Field(max_length=10)]


class EvidenceCheck(StrictModel):
    kind: Literal["location", "warning", "rainfall", "water_level"]
    status: Literal["supporting", "discrepancy", "insufficient"]
    detail: Text
    sources: Texts
    coverage: EvidenceCoverage | None = None

    @model_serializer(mode="wrap")
    def preserve_legacy_check(self, handler):
        data = handler(self)
        if "coverage" not in self.model_fields_set:
            data.pop("coverage", None)
        return data


class EvidenceBundle(StrictModel):
    checks: Annotated[list[EvidenceCheck], Field(max_length=4)] = Field(default_factory=list)
    items: Annotated[list[EvidenceItem], Field(max_length=30)]
    limitations: Texts


    @model_serializer(mode="wrap")
    def preserve_snapshot(self, handler):
        data = handler(self)
        if "checks" not in self.model_fields_set:
            data.pop("checks", None)
        return data


class AssessmentRequest(StrictModel):
    request_reference: Short
    input_version: Annotated[int, Field(ge=1)]
    schema_version: Literal["1"]
    report: Report
    evidence_bundle: EvidenceBundle


class ReportedFact(StrictModel):
    field: Short
    value: Text
    evidence_ids: Annotated[list[Literal["report:description"]], Field(min_length=1, max_length=1)]
    excerpts: Annotated[Texts, Field(min_length=1)]


class Conflict(StrictModel):
    field: Short
    description: Text
    evidence_ids: Ids
    excerpts: Annotated[Texts, Field(min_length=1)]


class ContextAssessment(StrictModel):
    statement: Text
    evidence_ids: Ids


class ResourceRecommendation(StrictModel):
    resource: Literal["Water rescue team", "Medical support", "Mobility assistance", "Evacuation transport", "Personal flotation devices"]
    reason: Text
    evidence_ids: Ids
    excerpts: Annotated[Texts, Field(min_length=1)]
    confirmation_needed: bool


class Assessment(StrictModel):
    summary: Annotated[str, Field(min_length=1, max_length=6000)]
    reported_facts: Annotated[list[ReportedFact], Field(max_length=20)]
    conflicts: Annotated[list[Conflict], Field(max_length=20)]
    unknowns: Texts
    clarification_questions: Texts
    context_assessment: Annotated[list[ContextAssessment], Field(max_length=20)]
    resource_recommendations: Annotated[list[ResourceRecommendation], Field(max_length=12)]
    limitations: Texts
    review_action: Literal["review_details", "contact_citizen", "review_promptly"] | None = None

    @model_serializer(mode="wrap")
    def preserve_legacy_review(self, handler):
        data = handler(self)
        if self.review_action is None:
            data.pop("review_action", None)
        return data
