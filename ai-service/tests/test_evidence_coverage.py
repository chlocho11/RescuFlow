"""Coverage counts usable source data independently of alignment outcomes."""
from copy import deepcopy
from datetime import datetime, timedelta
import importlib.util
import json
from pathlib import Path

from app.contracts import EvidenceBundle
from app.evidence import select_evidence

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("coverage_evidence_adapter", ROOT / "scripts/ai-local-evidence.py")
adapter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(adapter)
EXAMPLE = json.loads((ROOT / "dev-mocks/panic-evidence.json").read_text())
NOW = datetime.fromisoformat(EXAMPLE["reported_at"])


def checks(candidates=None, description="TEST ONLY near KK", now=NOW):
    raw = deepcopy(EXAMPLE["candidates"] if candidates is None else candidates)
    location = EXAMPLE["location"]
    selected = select_evidence(raw, location["point"]["lat"], location["point"]["lng"], now, ["Klang"])
    result = adapter.alignment_checks(
        {"description": description, "location": location}, "Klang",
        {"Subang Jaya": {"district": "Petaling"}}, selected["items"], raw, now=now)
    # The metadata must survive the trusted HTTP/worker schema.
    bundle = EvidenceBundle.model_validate_json(json.dumps({
        "checks": result, "items": selected["items"], "limitations": selected["limitations"]}))
    return bundle.model_dump(mode="json")["checks"]


def test_three_fresh_sources_count_even_when_water_is_below_warning():
    result = checks()
    assert sum(check["coverage"]["usable"] for check in result) == 3
    assert result[0]["coverage"]["usable"] is False  # A pin alone is insufficient.
    assert result[3]["status"] == "insufficient" and result[3]["coverage"]["usable"] is True
    assert all(check["coverage"]["sources"] for check in result[1:])
    assert result[3]["coverage"]["sources"][0]["timestamp"] == "2026-11-29T02:39:00Z"


def test_discrepancy_is_usable_when_a_real_district_comparison_exists():
    result = checks(description="TEST ONLY near Subang Jaya")
    assert result[0]["status"] == "discrepancy"
    assert result[0]["coverage"]["usable"] is True
    assert sum(check["coverage"]["usable"] for check in result) == 4


def test_fresh_zero_rain_is_usable_and_inconclusive():
    raw = deepcopy(EXAMPLE["candidates"])
    raw[1]["value"] = 0
    result = checks(raw)
    assert result[2]["status"] == "insufficient" and result[2]["coverage"]["usable"] is True


def test_missing_or_expired_sources_are_not_coverage():
    assert all(not check["coverage"]["usable"] for check in checks([]))
    raw = deepcopy(EXAMPLE["candidates"])
    raw[0]["valid_until"] = NOW.isoformat()
    assert sum(check["coverage"]["usable"] for check in checks(raw)) == 2


def test_stale_reading_and_stale_fetch_are_not_coverage():
    for timestamp in ("observed_at", "fetched_at"):
        raw = deepcopy(EXAMPLE["candidates"])
        raw[2][timestamp] = (NOW - timedelta(minutes=30)).isoformat()
        result = checks(raw)
        assert result[3]["coverage"]["usable"] is False
        assert result[3]["coverage"]["sources"]
        assert datetime.fromisoformat(result[3]["coverage"]["valid_until"]) <= NOW


def test_legacy_checks_remain_unchanged_without_metadata():
    legacy = {"checks": EXAMPLE["checks"], "items": [], "limitations": []}
    assert EvidenceBundle.model_validate_json(json.dumps(legacy)).model_dump(mode="json") == legacy
