# Citizen and Volunteer chat redesign — 23 November 2026

## Shipped locally

The approved dedicated chat layout replaces the inline expandable transcript for both roles. Track/Missions show a compact person row with Message (or View conversation) and the available phone action. Message opens the existing role-specific chat route.

The chat screen contains only Back, the person's name/role, the authorised call icon, message bubbles, Malaysia-local date separators/compact times, and a bottom composer. Own messages align right in muted blue; the other person's messages align left in white. Per-message sender labels, repeated headings, nested cards, request references and rescue details were removed from the conversation screen. The main menu/profile header and bottom app navigation are hidden only while on this screen.

Completed conversations retain history with one `Mission completed · Read-only` footer and no composer/call. Loading, access failure, retry, retained failed-send text and safe phone links remain. No delivery/read receipts or presence claims were invented.

The browser check exposed a pre-existing route whitelist omission. Citizen chat now passes through the existing sign-in/role/verification/UID gate, while Volunteer chat uses the existing trusted approval check. UUID/ownership/eligibility and send permissions remain validated by the unchanged conversation adapter and Supabase commands. No server deployment or migration was needed.

Back preserves the selected Citizen request and the Volunteer mission reference/filter. Message retries reuse the same key; foreground polling remains bounded and nonoverlapping. Incoming messages follow the latest view when near the bottom; scrolling up does not intentionally pull the reader away from history.

## Verification

- RED tests demonstrated absent dedicated chat links/layout and blocked signed-in chat routes before implementation; retained under `evidence/2026-11-23-chat-redesign/red-corrected` and `routes-red`.
- Final focused regression: **6 files / 60 tests passed**, exit 0. Includes shared chat/adapter, actual protected route + Back navigation, Citizen TrackingDetail, Volunteer missions and the established sign-in/onboarding flow. Additional safe-return unit test passed in route-green.
- `npm run build` passed. `npm run lint` passed with the same three pre-existing warnings outside this feature. Existing large-chunk build advisory remains.
- Independent read-only code review found no actionable issue, including review of the route whitelist fix.
- Live signed-in Citizen and Volunteer opened the same completed TEST ONLY conversation `9c3a5de5-c85e-4706-9517-2f6d6755a074` through the new entry links. The two previously verified messages loaded with the correct side alignment, one date separator, compact times and read-only footer.
- Live Back on Citizen reopened that exact completed request; Volunteer Back reopened that exact mission with `tab=completed&case=...` preserved.
- At desktop viewport 1037 × 683, Volunteer frame/chat were x=198.5, width=640, bottom=683; footer remained inside the frame. No horizontal overflow.
- At emulated 375 × 812, both Citizen and Volunteer frame/chat were x=0, width=375, bottom=812. Both message directions wrapped inside the frame; no horizontal overflow.
- An existing Citizen-owned labelled TEST ONLY assigned request was used only to inspect the active composer. At 375 × 812 a 700-character **unsent** draft grew to the 120 px input cap. Composer was x=0, y=667, width=375, bottom=812; send control was 46 × 46 at x=317, right=363, bottom=800, enabled. Draft was then cleared without sending. JSON geometry is in `evidence/2026-11-23-chat-redesign/browser/active-composer-375.json`.
- Temporary mobile emulation was cleared afterward. No SOS status, profile, assignment or message writes were made during the redesign check; existing conversation history was reused. Viewing Track may mark normal in-app updates read.

## Where to check

1. Citizen: `http://localhost:5173/track` → open an assigned request → **Message**. Chat opens inside the shared app frame. Back returns to the selected request.
2. Volunteer: `http://127.0.0.1:5173/volunteer/missions` → Active → open your mission → **Message**. Back restores the mission and current filter.
3. Completed history: open **Evacuation help — TEST ONLY — Klang chat and full SOS flow** in either role's Completed list → **View conversation**. Both earlier TEST ONLY messages remain visible and read-only.
4. Direct completed Volunteer route: `/volunteer/chat/9c3a5de5-c85e-4706-9517-2f6d6755a074` (signed in as its assigned approved Volunteer).

## Limits

Physical-phone soft keyboard, phone calling, 200% browser text zoom and the full-project regression were not repeated. The backend and actual two-account send/delivery were verified earlier in the [live SOS report](2026-11-23-live-chat-sos-report.md); this redesign additionally reran controlled send/retry/polling/permissions tests rather than sending more hosted messages.

Screenshot capture stalled; a native-window check reported the testing browser was minimized. No screenshot or completed pixel review is claimed. DOM/accessibility state, computed geometry, normal entry/Back interactions and the tests above are the actual UI evidence. The Impeccable context launcher could not install its engine cache; existing DESIGN.md and component patterns supplied the visual context.

No push, deployment, new service or schema change.
