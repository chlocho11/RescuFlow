"""Offline dataset preflight and human grading templates. This module makes no provider calls."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import sys
from typing import Annotated, Literal

from pydantic import Field, model_validator

SERVICE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SERVICE))
from app.assessment import redact
from app.contracts import Report, StrictModel


class Expected(StrictModel):
    total_people: Annotated[int, Field(ge=1, le=1000)] | None
    children_in_total: Annotated[int, Field(ge=0, le=1000)] | None
    water_depth: str | None
    source: Literal["firsthand", "secondhand", "unclear"]
    injury: Literal["present", "absent", "unknown"]
    required_details: Annotated[list[str], Field(min_length=1)]
    forbidden_claims: Annotated[list[str], Field(min_length=1)]

    @model_validator(mode="after")
    def included_children_fit_total(self):
        if self.total_people is not None and self.children_in_total is not None and self.children_in_total > self.total_people:
            raise ValueError("Included children exceed the reported total")
        return self


class EvaluationCase(StrictModel):
    id: str
    language: Literal["en", "ms", "zh", "mixed"]
    report: Report
    expected: Expected
    family: Annotated[str, Field(min_length=1)]


def load_datasets(directory=SERVICE / "evaluation"):
    """Validate both splits before selecting an input, including cross-split isolation."""
    datasets = {}
    all_ids, all_messages, development_families = set(), set(), set()
    for split, prefix, expected_count in [("development", "DEV", 30), ("heldout", "HOLD", 20)]:
        rows = json.loads((Path(directory) / f"multilingual-{split}.json").read_text(encoding="utf-8-sig"))
        if not isinstance(rows, list) or len(rows) != expected_count:
            raise ValueError(f"Expected {expected_count} cases in {split}")
        cases = [EvaluationCase.model_validate(row) for row in rows]
        for case in cases:
            if not re.fullmatch(prefix + r"-\d{3}", case.id) or case.id in all_ids:
                raise ValueError("Invalid or duplicate evaluation case ID")
            if not case.report.description.startswith("TEST ONLY"):
                raise ValueError("Evaluation requires labelled synthetic messages")
            message = " ".join(case.report.description.casefold().split())
            family = case.family.strip().casefold()
            if not family or message in all_messages:
                raise ValueError("Repeated message or empty scenario family")
            if split == "heldout" and family in development_families:
                raise ValueError("Scenario family overlaps the development split")
            if split == "development":
                development_families.add(family)
            all_ids.add(case.id)
            all_messages.add(message)
        datasets[split] = cases
    return datasets


def select_cases(datasets, split, case_id=None):
    if split not in datasets:
        raise ValueError("Unknown evaluation split")
    cases = datasets[split]
    if case_id is None:
        return cases
    selected = [case for case in cases if case.id == case_id]
    if not selected:
        raise ValueError("Case does not belong to the selected split")
    return selected


def model_input(case):
    """Labels and saved form selections stay outside the extraction request."""
    return {"message": redact(case.report.description)}


def grading_template(cases):
    return {"status": "pending", "provider_calls": 0, "cases": [
        {"id": case.id, "language": case.language, "status": "pending",
         "expected": case.expected.model_dump(),
         "field_checks": {"total_people": None, "children_in_total": None, "water_depth": None,
                          "source_attribution": None, "injury_status": None},
         "grades": {"english_cleanup": None, "fact_correctness": None, "invented_facts": None,
                    "negation_preserved": None, "uncertainty_preserved": None,
                    "evidence_grounding": None, "reviewer_notes": None},
         "usage": {"latency_ms": None, "input_tokens": None, "output_tokens": None, "cost_usd": None}}
        for case in cases]}


def summary(datasets, split, cases):
    return {"status": "offline_preflight_passed", "provider_calls": 0,
            "dataset_counts": {name: len(rows) for name, rows in datasets.items()},
            "split": split, "selected_count": len(cases), "selected_ids": [case.id for case in cases],
            "languages": dict(sorted(Counter(case.language for case in cases).items())),
            "accuracy": None, "grading_status": "pending"}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--split", choices=["development", "heldout"], default="development")
    parser.add_argument("--case", help="Select one case within the chosen split")
    parser.add_argument("--grading-output", type=Path, help="Write a new local human grading template")
    args = parser.parse_args(argv)
    try:
        datasets = load_datasets()
        cases = select_cases(datasets, args.split, args.case)
        if args.grading_output:
            with args.grading_output.open("x", encoding="utf-8") as destination:
                json.dump(grading_template(cases), destination, ensure_ascii=False, indent=2)
                destination.write("\n")
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    print(json.dumps(summary(datasets, args.split, cases), ensure_ascii=True, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
