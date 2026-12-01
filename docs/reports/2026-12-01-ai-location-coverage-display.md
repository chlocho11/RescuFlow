# Rescue location and always-visible coverage — 1 December 2026

Owner requested the saved Google Maps coordinates in Rescue details, without the typed address or model-extracted landmark, and a coverage area that never disappears.

- Rescue details now reads only the confirmed, valid saved map point and shows latitude/longitude to six decimal places. Missing/unconfirmed/invalid points are unavailable rather than replaced with message text. The original submission and cleaned message remain intact.
- Coverage stays visible during loading, queued, processing, failed and unavailable states. Pending/unavailable states display 0% with an explicit statement that no checks are confirmed yet; this is not a completed evidence assessment or fabricated processing progress.
- Completed assessments retain the actual usable/fresh evidence calculation. A real zero result now explains that no fresh evidence is available and that this is not an accuracy score. No pin-only credit or invented nonzero percentage was added.

Verification: six new regressions failed before the implementation. All **46 focused AssessmentPanel/EvidenceReview tests passed** afterward. Updated the older controlled FIRST-03 preview expectation because its fixture has no confirmed coordinates; its landmark remains in the cleaned/original messages. Production build/type check passed; lint passed with its existing redundant-boolean warning and build retains its existing chunk-size warning.

Actual signed-in Admin browser verified the retained synthetic report's coordinates `3.066835, 101.603904`, loading coverage text and completed 0% explanation. Existing monitoring is stale/missing; this increment does not refresh monitoring feeds or change evidence eligibility. No provider call, report mutation, approval/rejection, migration or hosted deployment was performed. Other workspace work was preserved.

[Try the updated saved report](http://127.0.0.1:5174/admin/sos/0ee35184-ec86-4a44-8fa5-5b7375ed3627).

![Actual coverage display](evidence/2026-12-01-ai-display-tweak/coverage.jpg)
