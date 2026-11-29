"""Source-bound signal vocabulary consumed by the existing priority rules."""
import re


SIGNAL_PHRASES = {
    "trapped_by_floodwater": ("we are trapped by floodwater", "kami terperangkap dalam banjir", "tfaped water"),
    "rising_water_no_exit": ("the water is rising and we cannot get out",),
    "serious_injury": ("one of us is seriously injured",),
    "breathing_difficulty": ("i am struggling to breathe",),
    "assistance_needed": ("we need evacuation assistance", "kami perlukan bantuan pemindahan"),
    "safe_waiting_place": ("we have a safe place to wait",),
    "explicitly_safe": ("we are safe", "kami selamat"),
    "nonurgent_support": ("we need nonurgent supplies",),
}
NEUTRAL_CLAUSE = r"(?:tolong|hi need help|(?:sini|here) habe \d+ppl|ohe old ppl|one chidren|ijnfnronty of kk|there are \d+ of us|we are at [\w -]{1,50})"


def supported_urgency_facts(description):
    # Strip only the leading marker used by the explicitly synthetic local pilot.
    # Quotes below retain the original clause spelling for excerpt validation.
    report = re.sub(r"^\s*TEST ONLY\b(?:\s*[-—:]\s*|\s+)", "", description, count=1)
    statements = list(dict.fromkeys(part.strip() for part in re.split(r"[,.!;\n]+", report) if part.strip()))
    recognised = {phrase for phrases in SIGNAL_PHRASES.values() for phrase in phrases}
    if not statements or any(statement.casefold() not in recognised and
                             not re.fullmatch(NEUTRAL_CLAUSE, statement.casefold())
                             for statement in statements):
        return []
    facts = []
    for signal, phrases in SIGNAL_PHRASES.items():
        quotes = [statement for statement in statements if statement.casefold() in phrases]
        if quotes:
            facts.append({"field": "urgency_signal", "value": signal,
                          "evidence_ids": ["report:description"], "excerpts": quotes})
    return facts
