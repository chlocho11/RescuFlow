# Small chat fixes — 23 November 2026

## 1. Composer focus — committed as `1ed426b`

The textarea remains focusable and temporarily read-only while sending. Pointer activation of Send preserves an already-focused composer; keyboard sends return focus after acknowledgement or failure if focus is still within the composer or on the page body. Moving to another control is respected. Hidden, unavailable/completed and unmounted chats are not deliberately refocused.

Existing save acknowledgement, idempotency keys, pending-send protection, draft retention, ownership checks and foreground polling remain unchanged.

Verification: the new regressions first reproduced four focus failures; the fix passed **25 focused tests** across chat UI, private adapter and protected route/Back coverage. Build and lint passed, with existing unrelated chunk/lint warnings retained.

Live browser checks on the already assigned TEST ONLY reference `68d0a97c-6539-4582-a609-3763d73bb45f`: Volunteer pointer send and Citizen Tab/Enter send both saved their message, cleared the draft, and left the textarea focused, enabled and editable. Two labelled focus-check messages were added; this conversation now shows seven messages. No SOS status, profile or role was changed.

Where to check: Citizen → Track → **TEST ONLY — redesigned chat live check** → Message; Volunteer → Missions → Active → the same case → Message. Send a message and continue typing in the same input. The test conversation remains assigned for inspection.

## 2. Input boundary

Changed the input border from `#a8b5bf` (~2.09:1 against white) to `#768997` (~3.62:1). Both live roles returned computed idle border `rgb(118, 137, 151)` on white. Focus styling remains visible. At 375 × 812 the frame and composer stayed within x=0/right=375/bottom=812, the 46 × 46 Send control stayed inside, and there was no horizontal overflow. Production build passed after the CSS change; temporary mobile emulation was reset.

## Limits

Desktop/browser focus was observed directly. Physical-phone soft-keyboard behavior remains separate. No push, deployment, migration or actual phone call was performed. The short-landscape notification-density suggestion from the earlier UX audit remains outside these two fixes.
