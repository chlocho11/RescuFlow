# Admin note, navigation and evidence detail follow-up — 1 December 2026

- Back is at the top left before the case heading. Scoped styles preserve queue/dashboard layout and unrelated edits.
- Decision note has a subdued suggested draft. Tab inserts it only into an empty field; Shift+Tab preserves navigation. Use suggestion supplies the equivalent touch action. Admin can edit the draft. Insertion does not submit, approve, reject or contact the Citizen.
- The draft is an app-provided status template, not a new model-generated answer. It is sent through the existing decision command only when Admin confirms. Reject refuses the unchanged generic status draft and still requires a specific reason. The reviewer identified this guard gap; a regression reproduced it before the fix.
- Empty Volunteer suggestion containers are omitted. Saved source-backed guidance and explicit resource-review/access restrictions remain unchanged; no advice is invented for an empty saved result.
- Report-time evidence keeps its actual freshness rules. Repeated source timestamps are grouped under Sources and dates instead of listed in every expanded finding.

Verification: DecisionNote/EvidenceReview/AssessmentPanel focused run passed 52 checks. Final combined Admin AI suite passed 74 with two environment-dependent checks skipped. Normal Admin route/queue suites passed 19, including Tab insertion without submission, Back before the heading, zero-coverage approval, reasoned override, preserved drafts and unchanged generic-draft rejection guard. Admin build/type check and lint passed. Existing bundle warnings remain. The final design detector returned no findings.

Actual signed-in Admin entry checked at 319 px and 375 px: Back alignment, editable Tab insertion, unchanged original/report-time result, no empty suggestions box and no horizontal overflow. The inserted draft was cleared; no decision or Citizen message was sent. Phone-width captures exclude private contact content: [Back](evidence/2026-12-01-saved-data-admin/back-phone.jpg), [draft](evidence/2026-12-01-saved-data-admin/note-phone.jpg). No physical-phone or OS-level reduced-motion test was performed; the existing reduced-motion rule remains.

Try [Admin SOS](http://127.0.0.1:5174/admin/sos), open a report, and focus Decision note. No paid API calls, report creation, hosted changes, migration, deployment or push.
