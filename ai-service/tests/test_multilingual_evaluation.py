import json
import pytest

from evaluation import multilingual


def row(prefix, index):
    return {
        "id": f"{prefix}-{index:03}", "language": "en", "family": f"{prefix}-scenario-{index}",
        "report": {"description": f"TEST ONLY - Two people need help at synthetic entrance {prefix} {index}.",
                   "people": 7, "emergency": "Evacuation help", "water_level": "Not sure",
                   "extra_help": [], "reported_urgency": None},
        "expected": {"total_people": 2, "children_in_total": None, "water_depth": None,
                     "source": "firsthand", "injury": "unknown", "required_details": ["Two reported people"],
                     "forbidden_claims": ["Invented water measurement"]},
    }


def write_sets(directory):
    rows = {"development": [row("DEV", index) for index in range(1, 31)],
            "heldout": [row("HOLD", index) for index in range(1, 21)]}
    for name, cases in rows.items():
        (directory / f"multilingual-{name}.json").write_text(json.dumps(cases), encoding="utf-8")
    return rows


def test_model_input_contains_only_redacted_description_and_no_labels_or_form():
    case = row("DEV", 1)
    case["report"]["description"] += " Email test-person@example.invalid."
    parsed = multilingual.EvaluationCase.model_validate(case)
    payload = multilingual.model_input(parsed)
    assert set(payload) == {"message"}
    assert "test-person@example.invalid" not in payload["message"]
    assert "[email removed]" in payload["message"]
    assert "required_details" not in json.dumps(payload)
    assert "Not sure" not in json.dumps(payload)


def test_dataset_selection_and_pending_grading_template(tmp_path):
    write_sets(tmp_path)
    datasets = multilingual.load_datasets(tmp_path)
    selected = multilingual.select_cases(datasets, "development", "DEV-001")
    result = multilingual.summary(datasets, "development", selected)
    assert result["dataset_counts"] == {"development": 30, "heldout": 20}
    assert result["selected_count"] == 1 and result["accuracy"] is None
    template = multilingual.grading_template(selected)
    assert template["provider_calls"] == 0 and template["status"] == "pending"
    assert all(value is None for value in template["cases"][0]["grades"].values())
    assert all(value is None for value in template["cases"][0]["field_checks"].values())
    assert all(value is None for value in template["cases"][0]["usage"].values())
    with pytest.raises(ValueError, match="does not belong"):
        multilingual.select_cases(datasets, "development", "HOLD-001")


@pytest.mark.parametrize("fault", ["duplicate_id", "cross_family", "duplicate_message", "bad_report", "wrong_count"])
def test_invalid_or_leaking_splits_are_rejected(tmp_path, fault):
    rows = write_sets(tmp_path)
    if fault == "duplicate_id":
        rows["development"][1]["id"] = rows["development"][0]["id"]
    elif fault == "cross_family":
        rows["heldout"][0]["family"] = rows["development"][0]["family"].upper()
    elif fault == "duplicate_message":
        rows["heldout"][0]["report"]["description"] = rows["development"][0]["report"]["description"]
    elif fault == "bad_report":
        rows["development"][0]["report"]["people"] = -1
    else:
        rows["heldout"].pop()
    for name, cases in rows.items():
        (tmp_path / f"multilingual-{name}.json").write_text(json.dumps(cases), encoding="utf-8")
    with pytest.raises(ValueError):
        multilingual.load_datasets(tmp_path)


def test_cli_prints_only_preflight_summary_and_writes_pending_review(tmp_path, monkeypatch, capsys):
    write_sets(tmp_path)
    datasets = multilingual.load_datasets(tmp_path)
    monkeypatch.setattr(multilingual, "load_datasets", lambda: datasets)
    output = tmp_path / "grading.json"
    assert multilingual.main(["--case", "DEV-001", "--grading-output", str(output)]) == 0
    printed = json.loads(capsys.readouterr().out)
    assert printed["provider_calls"] == 0
    assert "report" not in printed and "expected" not in printed
    assert json.loads(output.read_text())["cases"][0]["status"] == "pending"
