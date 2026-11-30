# Saved Citizen SOS to AI-assisted Admin review

Implemented locally on 30 November 2026. **No provider spending, hosted migration, hosted activation or new hosted test records in this increment.** Earlier approval for three migrations does not apply to the new intake migration.

## Implemented

Focused local commits: `5da3897` for the durable queue/private worker and `b65dd67` for the Admin layout. Both preserve unrelated edits. Nothing was pushed.

The existing trusted Citizen submission command is unchanged. A new default-off after-save queue captures the saved input version durably without waiting for AI. Private service-only commands claim a pending version once and seal its monitoring snapshot. The worker uses the existing authenticated FastAPI message-only boundary and private result-completion command. Contact and the precise submission location stay out of the model request; the trusted selector can use the saved location to compare existing monitoring context.

AI/model failure leaves the original report available for manual review. An uncertain claim/seal/save stops rather than causing another model request. Source-backed application rules and the existing database priority engine remain unchanged. The old pilot claim is isolated from submission-origin jobs so its older retry path cannot process them.

The Admin assessment now follows the supplied wireframe with the existing visual identity: coverage above the analysis, a desktop evidence rail with expandable details, stacked phone layout, and resource review below. Coverage retains its correct meaning and is not labelled AI accuracy.

## Actual verification

- The local integrated runner used normal `submit_citizen_sos` with synthetic authenticated claims, confirmed an idempotent receipt and one automatically queued job, called an authenticated loopback FastAPI service with a recorded fixture provider, validated and persisted the result, read it through the private Admin RPC, and approved with a reasoned priority override. The original remained intact. A second worker pass was idle. All schema, activation and report changes rolled back.
- The rejected-output version of that same test also passed: unsupported model counts were rejected; Admin still approved manually from the original. One fixture call, no paid retry. [Success export](evidence/2026-11-30-sos-ai-process/submission-success.json) and [failure export](evidence/2026-11-30-sos-ai-process/submission-failure.json).
- Local queue SQL checks cover default-off activation, trusted Citizen submission, duplicate submission, input-version changes, immutable evidence sealing, manual review before processing, expired/uncertain leases, pausing, role restrictions and legacy pilot isolation. Legacy pilot-job and priority tests passed with the new migration inside a rollback transaction.
- Review found and fixed two validation boundaries: a trusted 30-minute freshness notice must not be treated as a fabricated victim number, and an unsupported urgency signal must not survive worker validation merely because a normalizer would discard it. Both had failing regressions before their fixes. The worker checks both saved-input and provider-input hashes.
- At 1440 px, the actual signed-in Admin page rendered the analysis/evidence grid as approximately 540/348 px columns. At 375 px it rendered one approximately 298 px column. Coverage preceded analysis, keyboard Enter opened details, the original text expanded, and neither page had document-level horizontal overflow.

The browser test used an **existing hosted synthetic saved assessment** with the new local frontend. Its source timestamps are now stale, so coverage correctly displayed 0%; the capture is not a new current-weather reading. This browser observation does not exercise the new undeployed queue. The integrated queue test above used local synthetic database claims, not a real Firebase Citizen login.

Final checks: **214 offline Python tests passed**; **41 Admin feature tests passed**, including the exported automatic-submission result, with one unrelated optional standalone export test skipped; the Admin production build passed. Existing warnings remain for the Starlette test-client dependency and the large frontend bundle. No package upgrade was made for these warnings. Actual simultaneous multi-connection worker claiming was not exercised; transaction locking and single-attempt paths were covered locally.

![Desktop Admin assessment](evidence/2026-11-30-sos-ai-process/admin-desktop.jpg)

![Phone Admin assessment](evidence/2026-11-30-sos-ai-process/admin-phone.jpg)

## Next activation step

Review [the setup and activation plan](../../ai-service/SAVED_SOS_SETUP.md). The new `202611300001_sos_ai_submission_queue.sql` is ready for separately approved deployment and defaults to off. Real provider execution additionally needs server-only Supabase configuration, a running authenticated message-only service, intake activation and a new numeric spending allowance. No environment secrets were changed or printed here.

Real Citizen-browser automatic processing, always-on hosting, true concurrent-worker acceptance, broader model-quality evaluation and notifications remain distinct pending checks. The previous two hosted synthetic reports were not deleted or changed during this increment.
