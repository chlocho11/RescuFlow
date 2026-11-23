# Redesigned chat — live test and UX audit, 23 November 2026

## Result and scope

Core requested live tests passed on the committed redesign (`2b25d6b`): Citizen and Volunteer sent real messages through their normal assigned-case chat screens, received them automatically, returned to the same case with Back, and retained the conversation inside the shared app frame. This is not a claim that every UX detail or physical-phone behavior is release-ready: two minor issues were found below.

No application code, role grants, deployment or push was performed in this pass. One new clearly labelled TEST ONLY SOS was submitted through Citizen, approved in Admin, and accepted by the signed-in approved Volunteer. It remains **Assigned** for owner inspection rather than reopening a completed rescue.

Reference: `68d0a97c-6539-4582-a609-3763d73bb45f`.
Address label: **TEST ONLY — redesigned chat live check**.
Public rescue point: `3.0392164,101.4418818` (Klang town centre).
The original description and Admin note say TEST ONLY/no dispatch. Request-only synthetic contact was used; no saved profile was changed. Original existing cases were not reassigned or progressed. Viewing Track may mark its normal in-app updates read.

## Live functional checks

| Check | Actual result |
| --- | --- |
| Genuine Citizen → Volunteer send | TEST ONLY Citizen 01 saved; composer cleared; appeared in Volunteer chat automatically without refresh |
| Genuine Volunteer → Citizen reply | TEST ONLY Volunteer 01 saved and appeared in Citizen chat automatically without refresh |
| Long/multilingual message | Citizen sent a 1,370-character, 12-line TEST ONLY message with Malay, Chinese and English. It wrapped inside the phone-width message area |
| Reading older messages | Citizen scrolled to top (`scrollTop=0`); Volunteer 02 arrived, count changed from 3 to 4 while scrollTop remained 0 |
| Follow latest after own send | After the recovery message was acknowledged, composer cleared and the message list returned to its bottom |
| Offline handling | Emulated offline removed live actions/history and showed Conversation unavailable plus Retry; no fake send success appeared |
| Draft recovery | Draft remained in component state during outage; reconnect automatically restored it before a manual Retry was needed. Sending once after reconnect produced exactly one Citizen 03 message on the Volunteer side |
| Reopened history | Both Back actions and reopening chat fetched all five saved messages |
| Citizen Back | Returned to `/track` with the exact new request open (`68d0a97c-6539-4582-a609-3763d73bb45f`) |
| Volunteer Back | Returned to `/volunteer/missions?tab=active&case=68d0a97c-6539-4582-a609-3763d73bb45f` with the exact mission open |
| Completed history | Separately opened the older completed TEST ONLY conversation `9c3a5de5-c85e-4706-9517-2f6d6755a074`; two saved messages, read-only footer, no composer/call |
| Keyboard | Enter added a newline without sending; Tab reached Send message with a visible 3 px focus outline. Unsent keyboard draft was cleared |
| Touch targets | Call measured 44 × 44 px; Send measured 46 × 46 px |

Existing foreground polling/resume behavior is preserved: automatic arrival does not mean the browser promises background/native push or continuous hidden-tab polling. No refresh button or reload was used to receive the live chat messages.

The offline polling failure occurred before an offline submit could reliably execute; this test proves outage/draft recovery, not an ambiguous in-flight send cancellation. Idempotent retry and overlapping/late poll guards are checked separately by the controlled tests.

A read-only hosted query independently confirmed status `assigned`, **5 messages**, **3 Citizen**, **2 Volunteer**, **5 distinct sends**. See `evidence/2026-11-23-chat-live-ux/hosted-counts.txt`.

## Frame and usability checks

- Desktop chat remains centred within the existing 640 px shared frame.
- Citizen 375 × 812: chat x=0/right=375/bottom=812; with real weather/SOS notices occupying 144 px above it, header remained inside the frame and the composer ended exactly at y=812. No page/message horizontal overflow.
- Volunteer 320 × 568: frame/chat width=320; composer bottom=568; input right=252 and Send right=308. No page/message horizontal overflow.
- Citizen landscape 812 × 375: frame x=86/width=640/bottom=375; composer y=302.40625/bottom=375; Send right=710/bottom=363. The message list remained scrollable but was only 93.40625 px high because notices occupied 144 px.
- Blue own-message and white incoming-message directions were correct for each role. One Malaysia date separator and compact local timestamps were present, with no repeated sender labels or mission details in the chat screen.
- Temporary network, viewport and browser-zoom settings were reset after checking. The keyboard zoom shortcut did not produce a demonstrable changed layout viewport, so 200% browser zoom is **not** counted as passed.

## UX audit — findings remain unfixed

### P2 — focus lost after sending

`user-web/src/features/rescue-communication/RescueCommunication.tsx:100` disables both the textarea and sending button during a send. After successful sends on both live roles, `document.activeElement` was `BODY`, not the composer. Repeated keyboard conversation requires focusing Message again. Phone keyboard dismissal was not directly tested. Preserve composer focus where appropriate across sending/acknowledgement, without stealing focus if the user deliberately moves elsewhere.

### P2 — faint input boundary

`user-web/src/features/rescue-communication/RescueCommunication.css:29` uses `#a8b5bf` against white, approximately **2.09:1** contrast. This is below the 3:1 control-boundary target; strengthen the border within the approved palette. Supporting text (`#52616e`/white, ~6.38:1) and own-bubble text (white/`#365f7d`, ~6.80:1) are readable by contrast calculation. This is a bounded contrast check, not WCAG certification.

### P3 — notices crowd short landscape chat

Weather/SOS notices correctly remain visible and do not push the composer out of the frame, but leave only ~93 px for messages in the measured short landscape view. Consider a compact notice treatment while chatting; preserve important warning access. This is a usability trade-off, not horizontal overflow or a failed send.

### Bounded audit score

| Dimension | Score / 4 | Evidence and limitation |
| --- | --- | --- |
| Accessibility | 3 | Labels, keyboard order, focus outline and touch sizes checked; input boundary/focus issues remain |
| Performance | 3 | Bounded nonoverlapping foreground polling and latest-100 rendering retained; no device profiling performed |
| Responsive behavior | 3 | Desktop, 320px, 375px and landscape measured; real keyboard and verified text zoom remain pending |
| Theming | 2 | Approved light palette retained, but this feature still uses hard-coded colors rather than shared tokens; dark theme is outside approved scope |
| Implementation integrity | 3 | Existing frame/roles, no invented presence or delivery receipts, read-only completion; pixel review unavailable |
| Total | 14 / 20 | Good core usability with the specific follow-ups above; not a whole-app score |

## Checks and limits

Current focused controlled tests passed **3 files / 20 tests**, exit 0 (chat UI, private adapter, protected access and Back routes), recorded under `evidence/2026-11-23-chat-live-ux/controlled`. Earlier 60-test/build/lint evidence belongs to the unchanged redesign commit and is not presented as a newly repeated full regression.

Screenshot capture stalled even after the owner restored testing Chrome. Native browser-control fallback also timed out. No screenshot artifact or completed pixel review is claimed. Browser DOM/accessibility observations, computed geometry, actual trusted writes/other-account reads, the independent code review and read-only hosted counts supply this report's evidence.

Physical-phone soft keyboard, screen-reader speech, verified 200% text zoom, actual phone calling, in-flight network ambiguity and new adversarial cross-account live attempts were not verified here. Existing controlled authorization/retry tests remain distinct.

## Where the owner can check

1. Citizen: `http://localhost:5173/track` → **Evacuation help — TEST ONLY — redesigned chat live check** → **Message**. The five test messages are retained.
2. Volunteer: `http://127.0.0.1:5173/volunteer/missions` → **Active** → that same mission → **Message**. Back restores the same mission/filter.
3. Citizen direct chat: `http://localhost:5173/chat/68d0a97c-6539-4582-a609-3763d73bb45f`.
4. Volunteer direct chat: `http://127.0.0.1:5173/volunteer/chat/68d0a97c-6539-4582-a609-3763d73bb45f`.
5. Completed read-only example remains available in Completed under **TEST ONLY — Klang chat and full SOS flow**.

Records intentionally left: one assigned TEST ONLY SOS, its Admin review/assignment events, five messages, and any normal notification-outbox records generated by that workflow. No records were deleted, and no real emergency or phone call was dispatched.
