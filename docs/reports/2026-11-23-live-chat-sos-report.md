# Real Citizen–Volunteer chat and SOS flow — 23 November 2026

## Result

The signed-in Citizen, approved Volunteer and Admin completed one genuine hosted test workflow through the normal app commands. No app code, migrations, deployment or push was performed during this verification.

Labelled TEST ONLY reference: `9c3a5de5-c85e-4706-9517-2f6d6755a074`.
Request: Evacuation help; one person; water level Not sure; no photos. Request address/description explicitly say TEST ONLY and no real dispatch. The public Klang town-centre rescue point is `3.0392164,101.4418818`. A request-only synthetic name and phone were used; the saved Citizen profile was not edited. Existing requests were not mutated.

## Observed live sequence (MYT)

| Step | Observed result | Time shown by app |
| --- | --- | --- |
| Citizen SOS | Confirmed receipt, reference and original details; not merely a local preview | 12:26 pm |
| Admin queue | New TEST ONLY request appeared without pressing Refresh | 12:26 pm |
| Admin approval | Approved only this reference, with TEST ONLY review note | 12:27 pm |
| Citizen Track | Open progress sheet changed from Under review to Awaiting a Volunteer automatically | 12:27 pm |
| Volunteer acceptance | Same reference accepted; canonical Missions stayed open and switched to Active; exact assigned location became visible | 12:27 pm |
| Citizen assignment | Track changed automatically to Assigned; in-app notice said a Volunteer accepted the SOS | 12:27 pm |
| Citizen → Volunteer chat | Citizen message acknowledged, composer cleared, received by Volunteer without reload | 12:28 pm |
| Volunteer → Citizen chat | Volunteer reply acknowledged, received by Citizen without reload; exactly two messages visible | 12:28 pm |
| En route | Volunteer On the way; Citizen Track changed automatically and showed en-route notice | 12:29 pm |
| Assistance | Volunteer Assistance in progress; Citizen Track changed automatically with matching timeline/notice | 12:30 pm |
| Completed | Volunteer moved to Completed; Citizen Track changed automatically to Rescue completed, retaining full timeline | 12:30 pm |
| Completed chat | Both sides reopened the conversation, retained the two messages and showed Read-only after completion; no send textbox/button or call action | After completion |

No Citizen reload, Refresh button or route navigation was used between approval, assignment and the three mission-stage observations. The Citizen view was allowed to transition automatically between progress/details layouts. Messages were retrieved by the other signed-in account through the existing foreground polling path.

A read-only hosted SQL check independently confirmed this exact reference has status `completed`, `message_count=2`, and `sender_roles=2` in project `hakzfybequdjnkczexhy`. No privileged writes were used to manufacture the workflow.

Messages retained:

- Citizen: `TEST ONLY Citizen: Can you confirm you received this test SOS?`
- Volunteer: `TEST ONLY Volunteer: Received. This is a test; no real dispatch.`

## Navigation and frame

Navigate opened an actual Google Maps tab using `api=1&destination=3.0392164%2C101.4418818&dir_action=navigate`. Maps displayed a route starting at Your location to the saved rescue point. No actual journey or call was made. The app does not claim a flood-safe route or its own ETA.

At the tested desktop viewport (1037 × 683), the Volunteer native dialog was x=198.5, right=838.5, width=640, bottom=683. Its shared `.rf-app.rf-volunteer` frame had the same horizontal bounds. Dialog scrollWidth and clientWidth were both 625: no horizontal overflow. This is desktop framed-layout evidence, not a physical-phone test.

The browser click helper sometimes reported noninteractive hidden radio inputs or clicked through the fixed navigation during form setup. The draft was discarded before submission, rebuilt, and every final review value was checked. DOM activation of the rendered radio/progress/review controls was used where necessary; no backend/API bypass supplied the test status. Treat physical touch/scroll coverage as separate testing.

## Where to check

1. Citizen: `http://localhost:5173/track` → Completed → **Evacuation help**, address **TEST ONLY — Klang chat and full SOS flow**. Open it for the full Received/Approved/Assigned/On the way/Assistance/Completed timeline.
2. Citizen: **View conversation** inside that completed request. Both TEST ONLY messages should remain, read-only.
3. Volunteer: `http://127.0.0.1:5173/volunteer/missions?tab=completed&case=9c3a5de5-c85e-4706-9517-2f6d6755a074` → **View conversation**. Same history, no send/call controls.
4. Admin: `http://127.0.0.1:5174/admin/sos/9c3a5de5-c85e-4706-9517-2f6d6755a074` for the original report and final server status. The already-open Admin detail was not separately refreshed after completion in this run.

## Remaining boundaries and records

One completed labelled hosted SOS, its review/assignment/status events and two messages remain intentionally for inspection. Nothing was deleted. The test may also create normal notification-outbox entries; Windows delivery was not inspected this run.

Screenshot export was denied by the browser tool's filesystem roots; a screenshot-only capture and final full page-reload check then stalled and were abandoned. No screenshot artifact or successful full reload is claimed. Reopening the conversation after completion was verified on both live accounts. Physical phones, a full-page reload persistence check, live simultaneous acceptance by two Volunteers, cross-account attack attempts, photo upload/retry, actual calls, closed-tab push and a fresh full-project regression were not part of this acceptance pass. Earlier controlled/local security and regression evidence remains distinct.
