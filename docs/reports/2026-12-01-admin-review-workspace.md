# Admin review workspace — 1 December 2026

## Owner-requested presentation

The normal Admin review no longer displays test/app-data banners or top-level source-selection buttons. Coverage retains its actual available-input count and percentage. Source choice, timestamps and the explanation of the metric remain under Sources; source age is not rewritten and availability is not presented as report authenticity. The backend assessment, model contract, priority rules and stored evidence are unchanged.

Case details now displays only the Citizen's original submitted emergency, people count, water-depth selection, extra help, saved address and contact. This supersedes the earlier coordinate-only/combined-message detail design. AI-extracted facts and citations remain accessible in the collapsed evidence disclosure; they do not replace original form values. The cleaned message and expandable original remain separate. Call appears beside the contact number as a disabled button with Calling is not connected; no telephone URI, outbound call or simulated success is implemented.

Refresh assessment is removed from completed/pending results. A Retry loading action remains only for unavailable/failed reads and does not invoke OpenAI. Empty guidance boxes stay hidden; actual saved guidance still respects Admin resource-review and staleness restrictions.

## Layout and motion

Wide desktop review is a left/centre/right workspace using the existing navigation, a centre case column and the decision card on the right. Priority stays above the scrolling case content. At width >=1150 and height >=720, the document stays fixed and the centre scrolls. Right-panel overflow is an accessibility fallback for exceptional long notes/errors. At shorter desktop heights the two-column case/decision arrangement remains with accessible overflow; narrow phones stack normally.

Priority cards have semantic tinted borders and a restrained shadow glow with one 750 ms arrival animation. Reduced motion disables this animation. The panel retains the app's Source Sans typography, neutral surfaces, blue accents, visible focus and usable touch targets. Back remains at the top left. Priority override reason and editable Citizen-note suggestion remain in the right decision card.

## Verification

- Original-form regressions reproduced five prior behaviours and passed after implementation: authoritative count/depth/address, missing-address truthfulness and no real Call action.
- Final Admin AI suite: 74 passed, two database-export checks environment-dependent/skipped (15-second per-test budget for this loaded machine). Updated tests follow the new original-form presentation, retained extraction in evidence, source switching after AI failure, and removed Refresh control. One resource-review interaction hit its default 5-second test timeout during concurrent build/browser activity; the isolated 15-second-budget rerun passed both the resource-review acknowledgement and extracted-count checks (2/2), and the final full suite then passed, with no production change needed for the timeout.
- Normal Admin route/queue/location suites: 23 passed, including decision region placement, original address, unchanged reasoned override/approval, draft protection and source failure behaviour.
- Admin production/type build and lint passed. Existing bundle-size and mixed static/dynamic-import warnings remain. The design detector returned no findings.
- Actual signed-in Admin entry inspected at 1440x1000 and 1280x900. Document height remained 900 at 1280x900; centre scroll changed while page scroll stayed zero and decision/priority top positions stayed fixed. With override reason open, buttons ended at y841 and the decision card at y858, within the 900px viewport. At 1280x768 the document also stayed at viewport height, centre overflow was active, right-panel client/scroll heights were both 554px (no right overflow), and action buttons ended at y683. The unsaved override was cleared without submitting a decision.
- Actual 375x812 view inspected: document scroll remains available, priorities and decision form stack, and page content width stays within the viewport. Disabled Call and original submitted address confirmed. Reduced-motion CSS override is present; an OS-level reduced-motion run and real-phone run were not performed.
- Existing saved ready/failed/reviewed controls were preserved; no new report, approval, rejection, Citizen message, hosted migration/deployment, paid AI call or push was made.

[Admin SOS queue](http://127.0.0.1:5174/admin/sos) → Review/View a report. [Desktop preview](evidence/2026-12-01-admin-workspace/desktop.jpg) · [Phone preview](evidence/2026-12-01-admin-workspace/phone.jpg). Captures are cropped before private contact information. Original report contents and previously labelled development data have not been rewritten for presentation.
