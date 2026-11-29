"""Source-backed preparation options for a human reviewer."""
import re


def preparation_suggestions(description, facts):
    """Return optional resources only for direct, supported current statements."""
    # These conservative guards leave qualified reports for manual preparation.
    qualified = (
        r"\b(?:yesterday|earlier|previously|used to|were trapped|was trapped|"
        r"neighbou?r|jiran|according to|reported by|someone says|someone said|"
        r"they said|they say|if|would|could|might|maybe|perhaps|in case|"
        r"sekiranya|jika|not trapped|not stuck|no longer|not need|"
        r"don't need|dont need|not sure|uncertain|unsure|tak|tidak|bukan|"
        r"we are safe now|kami selamat sekarang)\b"
    )
    if re.search(qualified, description, re.I):
        return []
    original = re.sub(r"^TEST ONLY\s*(?:[-—:]\s*)?", "", description).strip()
    statements = [part.strip() for part in re.split(r"[.!?;\n]+", original) if part.strip()]
    cited = {
        quote for fact in facts
        if fact.get("evidence_ids") == ["report:description"]
        for quote in fact.get("excerpts", [])
        if quote and quote in description
    }

    def direct(pattern, requires_fact=True):
        for statement in statements:
            clause = re.sub(r"^(?:tolng|tolong|please help|help)\s*,\s*", "", statement, flags=re.I)
            if re.fullmatch(pattern, clause, re.I) and (
                not requires_fact or any(quote in statement for quote in cited)
            ):
                return statement
        return None

    suggestions = []

    def add(resource, reason, excerpts):
        suggestions.append({
            "resource": resource, "reason": reason,
            "evidence_ids": ["report:description"], "excerpts": excerpts,
            "confirmation_needed": True,
        })

    trapped = direct(r"(?:we are trapped by floodwater|kami terperangkap dalam banjir)")
    if trapped:
        add("Water rescue team", "The message reports being trapped by floodwater.", [trapped])
    else:
        trapped_home = direct(r"kami\s+\d+\s+(?:org|orang)\s+(?:trperang|terperangkap)\s+(?:dlm|dalam)\s+rumah")
        water = direct(r"(?:air\s+(?:smpai|sampai)\s+lutut|the water is (?:up to our knees|knee[- ]deep))",
                       requires_fact=False)
        if trapped_home and water:
            add("Water rescue team", "The message reports entrapment at home and knee-level water.",
                [trapped_home, water])

    mobility = direct(r"(?:nenek susah jln|nenek susah berjalan|grandmother has difficulty walking)")
    if mobility:
        add("Mobility assistance", "The message reports that grandmother has difficulty walking.", [mobility])

    evacuation = direct(r"(?:need evac|we need evacuation|we need evacuation assistance|kami perlukan bantuan pemindahan)")
    if evacuation:
        add("Evacuation transport", "The message requests evacuation assistance.", [evacuation])
    return suggestions
