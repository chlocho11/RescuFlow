# AI pilot checkpoint for 05:30 MYT, 30 November 2026

The local work queue completed before the deadline. The simplified live call used one attempt and cost US$0.00078825 before tax. It returned the following summary.

> Help, we are 4 people trapped inside a house. The water is up to our knees. One child is with us.

Live validation failed because the group total and included child were formatted as separate people facts. Source-checked normalization made the exact response pass offline. A further regression caught the same child count returned as a decimal alone and now preserves four people including one child.

At 375 × 812 the [Admin replay](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-01-simple-live) displayed the original model summary, total of four, one child, knee-deep from the message and knee-to-waist from the form. The app displayed Within selected range.

Verification passed 86 offline Python checks and 25 Admin AI checks. The saved-assessment export came from a synthetic local PostgreSQL transaction that rolled back. The single-call runner now records a request fingerprint and elapsed time even after rejection. This run made zero additional provider requests.

The simplified extractor remains an evaluation path. Current saved-SOS worker tests still use the broader contract. Remaining work is a separately budgeted live FIRST-02 evaluation and coordinated saved-worker integration. Passing these controlled fixtures establishes local validation behavior. Broader multilingual model quality remains unmeasured.

The resumed queue added controlled Admin previews for FIRST-02 to FIRST-04 from the same fixtures used in Python checks. At 375 × 812, FIRST-02 displayed 3–5 people and the mobility need. FIRST-03 kept shop M and unknown depth. FIRST-04 retained the neighbour as the source of rising water and the explicit absence of injury. The latter two were checked for horizontal overflow and fitted the viewport. All 86 Python checks and 27 Admin checks passed. These three cards are labelled controlled offline examples.
