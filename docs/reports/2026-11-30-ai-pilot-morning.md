# AI pilot checkpoint for 05:30 MYT, 30 November 2026

The local work queue completed before the deadline. The simplified live call used one attempt and cost US$0.00078825 before tax. It returned the following summary.

> Help, we are 4 people trapped inside a house. The water is up to our knees. One child is with us.

Live validation failed because the group total and included child were formatted as separate people facts. Source-checked normalization made the exact response pass offline. A further regression caught the same child count returned as a decimal alone and now preserves four people including one child.

At 375 × 812 the [Admin replay](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-01-simple-live) displayed the original model summary, total of four, one child, knee-deep from the message and knee-to-waist from the form. The app displayed Within selected range.

Verification passed 86 offline Python checks and 25 Admin AI checks. The saved-assessment export came from a synthetic local PostgreSQL transaction that rolled back. The single-call runner now records a request fingerprint and elapsed time even after rejection. This run made zero additional provider requests.

The simplified extractor is now connected to the optional local saved-SOS mode described below. Passing these controlled fixtures establishes local validation behavior. Broader multilingual model quality remains unmeasured.

The resumed queue added controlled Admin previews for FIRST-02 to FIRST-04 from the same fixtures used in Python checks. At 375 × 812, FIRST-02 displayed 3–5 people and the mobility need. FIRST-03 kept shop M and unknown depth. FIRST-04 retained the neighbour as the source of rising water and the explicit absence of injury. The latter two were checked for horizontal overflow and fitted the viewport. All 86 Python checks and 27 Admin checks passed. These three cards are labelled controlled offline examples.

## Local saved-SOS implementation

The simpler extractor now works through the authenticated FastAPI endpoint in explicit message-only mode. The existing worker saves the checked result and Admin reads it through the protected RPC. The original form, submission pin and monitoring snapshot remain intact. Model input contains the description alone. Application code computes count discrepancies and supported water-depth comparisons.

The four prepared saved cases passed this complete local path with controlled outputs. FIRST-01 reused the exact paid response recorded earlier. An invalid-output case left the original report under review. A second worker pass was idle after success and failure, and private assessment access was denied to the Citizen. All synthetic database rows rolled back.

Latest verification passed 98 Python tests, 28 Admin tests and the Admin production build. One separate legacy-export test skipped because this run supplied the message-only export. The [saved FIRST-01 preview](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-01-saved) fitted a 375 × 812 touch viewport with no horizontal overflow.

Local commits are `c2ed4f5` for the additional child-count correction, `a5b2a86` for the service adapter and `d115a27` for persistence and Admin verification. This work made zero further paid requests. The follow-up below restores source-backed preparation and urgency in the simpler mode. Real-user automatic enqueue, live quality evaluation and hosted operation remain pending.

## Completed priority and preparation follow-up

The saved adapter now derives the approved urgency signals from explicit source statements and leaves ranking to the existing database engine. It preserves source excerpts and suppresses signals for unrecognised, negated, historical and secondhand statements. Source-backed preparation uses the existing categories and requires Admin review before assigned Volunteer access. The source rules cover a bounded set of direct English and Malay statements; ambiguous reports continue to manual review.

Local rollback cases verified High, Medium, Low and Needs Admin review from saved text, Admin approval, Volunteer acceptance and original-data preservation. Guidance was unavailable before resource review, available afterward to the assignee and denied to outsiders. The script left no test records.

Latest checks passed 136 Python tests, 28 Admin AI tests, 19 mission guidance tests and both production builds. One optional legacy Admin export test skipped in the message-only export run. At 375 × 812 both of these real-component previews fitted without horizontal overflow.

- [Admin reviewed preparation](http://127.0.0.1:5174/admin/dev/panic-review?case=MISSION-reviewed)
- [Assigned Volunteer preparation](http://127.0.0.1:5173/dev/preview/mission-preparation)
- [Saved FIRST-01 and retained evidence](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-01-saved)

Follow-up local commits are `5ed7924` for the shared urgency rules, `9c81acc` for preparation and message-mode integration, and `d048eb0` for the priority-to-mission verification and previews. No additional paid API request was made. The original single simplified call cost US$0.00078825 before tax.

The owner clarified that completed authorised work should finish early. The local queue is complete and the agent can stop. Next acceptance requires a separately budgeted live FIRST-02 test. The current increment verifies local integration using recorded or controlled model output and preserves the original report after failure.
