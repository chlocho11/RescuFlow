from copy import deepcopy


def request_data():
    return {"request_reference": "TEST ONLY-001", "input_version": 1, "schema_version": "1",
            "report": {"emergency": "flood", "water_level": "knee", "reported_urgency": "urgent",
                       "people": 2, "extra_help": [], "description": "Two people need help. One cannot walk."},
            "evidence_bundle": {"items": [], "limitations": ["No current monitoring evidence."]}}


def assessment_data():
    return {"summary": "Two people need help; one cannot walk.",
            "reported_facts": [{"field": "people", "value": "2", "evidence_ids": ["report:description"],
                                "excerpts": ["Two people"]}],
            "conflicts": [], "unknowns": ["Equipment availability"],
            "clarification_questions": ["What assistance is available?"], "context_assessment": [],
            "resource_recommendations": [{"resource": "Mobility assistance", "reason": "One cannot walk.",
                                          "evidence_ids": ["report:description"],
                                          "excerpts": ["One cannot walk."],
                                          "confirmation_needed": True}],
            "limitations": ["No current monitoring evidence."]}


class FixtureProvider:
    model = "controlled-fixture"

    def __init__(self, result=None, error=None):
        self.result = deepcopy(result if result is not None else assessment_data())
        self.error = error
        self.payloads = []

    async def generate(self, payload, output_type, instructions):
        self.payloads.append(payload)
        if self.error:
            raise self.error
        return self.result, {"input_tokens": 10, "output_tokens": 20, "total_tokens": 30}

