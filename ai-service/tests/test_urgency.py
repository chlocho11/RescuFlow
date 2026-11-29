"""Conservative source-derived signals for the existing trusted priority engine."""
import pytest

from app.urgency import supported_urgency_facts


@pytest.mark.parametrize(("message", "signals"), [
    ("We are trapped by floodwater.", ["trapped_by_floodwater"]),
    ("TEST ONLY - We are trapped by floodwater.", ["trapped_by_floodwater"]),
    ("TEST ONLY — kami terperangkap dalam banjir.", ["trapped_by_floodwater"]),
    ("We need evacuation assistance. We have a safe place to wait.",
     ["assistance_needed", "safe_waiting_place"]),
    ("We are safe. We need nonurgent supplies.", ["explicitly_safe", "nonurgent_support"]),
    ("We are safe. We are trapped by floodwater.", ["trapped_by_floodwater", "explicitly_safe"]),
    ("Tolong cepat!", []),
    ("We are not trapped by floodwater.", []),
    ("Yesterday, we are trapped by floodwater was our message.", []),
    ("Someone posted: we are trapped by floodwater.", []),
    ("We are safe, but the water is rising around us.", []),
    ("We need nonurgent supplies. I cannot confirm we are safe.", []),
])
def test_only_current_supported_clauses_supply_signals(message, signals):
    facts = supported_urgency_facts(message)
    assert [fact["value"] for fact in facts] == signals
    for fact in facts:
        assert fact["field"] == "urgency_signal"
        assert fact["evidence_ids"] == ["report:description"]
        assert all(quote in message for quote in fact["excerpts"])


def test_neutral_context_keeps_exact_source_case_and_deduplicates():
    message = "TEST ONLY: We are trapped by floodwater. There are 8 of us. We are trapped by floodwater."
    assert supported_urgency_facts(message) == [{
        "field": "urgency_signal", "value": "trapped_by_floodwater",
        "evidence_ids": ["report:description"], "excerpts": ["We are trapped by floodwater"],
    }]


def test_test_only_in_middle_is_not_stripped():
    assert supported_urgency_facts("This was TEST ONLY - We are safe. We need nonurgent supplies.") == []
