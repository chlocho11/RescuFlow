# Signed-in Admin acceptance — 30 November 2026

## Actual browser result

The owner signed in at http://127.0.0.1:5174/admin/sos. The actual Firebase session was present, its email was verified, and the trusted `can_review_citizen_sos` RPC returned true. The browser used the configured hosted Supabase endpoint; a local frontend URL does not mean a local database.

The basic `citizen_sos_requests` read succeeded with a zero-row limit. The queue's priority-field read failed with PostgreSQL code `42703`: `column citizen_sos_requests.priority_level does not exist`. A read of `get_sos_ai_assessment` using a nonexistent reference failed with `PGRST202`: the function was not found in the API schema cache. No report content was fetched by these diagnostic reads.

At 375 × 812 the normal SOS Queue displayed “Requests could not be loaded.” without horizontal overflow. The deployed API does not expose the contracts required by this local AI/priority UI. An audit of hosted migration state and schema-cache exposure is required before deciding which migrations to apply. This check does not establish whether every related migration is absent.

**Blocked:** actual signed-in coverage/details, approval at low or zero coverage, reason-required override, confirmed server audit, reload persistence and repeated-decision protection in the browser. No authenticated approval or override was attempted. No hosted test report was created, existing report changed, service deployed, or paid model called.

## Separate controlled verification

- `npm test -- src/test/AdminAiRoute.test.tsx` in `user-web`: three tests passed. These use controlled RPC responses and exercise the normal LiveSos component, not Firebase sign-in. They cover unavailable AI/manual approval, required override reason, zero coverage, and rendering only after a confirmed response.
- `supabase/tests/sos_review_priority.sql` against local Docker PostgreSQL: passed through `ROLLBACK`. It checked seven synthetic reports, reason-required override, retained under-review state after a rejected override, confirmed priority and reviewer/time audit, approval with unassessed urgency, and rejection of a repeated decision. Synthetic reviewer claims are controlled database tests, not actual Firebase authentication. All inserted reports and audit rows rolled back; no test records remain from this run.

No implementation change was justified by this environment mismatch. Existing unrelated edits were preserved.

## Where to view

- [Signed-in normal Admin queue](http://127.0.0.1:5174/admin/sos): currently shows the hosted-contract error described above.
- [Local synthetic coverage preview](http://127.0.0.1:5174/admin/dev/panic-review?case=COVERAGE): uses the actual assessment component with captured synthetic data. Its coverage expires with its source timestamps; it is not a signed-in acceptance test.
- [Earlier phone-width coverage capture](evidence/2026-11-30-coverage/coverage-phone.jpg): shows the fresh synthetic snapshot at 75%, not current live monitoring.

## Next steps and notifications

1. Audit the hosted AI/priority migration dependencies and API exposure, then prepare the exact deployment changes for separate owner approval. After approval and application, repeat this signed-in acceptance on labelled synthetic reports, with explicit test-record accounting.
2. AI rollout remains separate: automatic enqueue after durable real SOS submission, hosted authenticated worker/service operation, and broader multilingual quality evaluation are pending. The proposed five-call multilingual batch has no spending approval. Notification work does not require those AI calls or AI deployment.
3. Begin notifications with an audit of existing implementation and configuration. `notificationData.ts` already derives in-app rescue events from tracking history; `citizenPush.ts`, `citizen-push-worker.js`, database queues and the `citizen-push` Edge Function already exist. Their existence establishes neither current deployment nor delivery.
4. Verify in-app Citizen updates for approval, assignment and each mission transition, plus the intended Volunteer event coverage. Then inspect the push sender, VAPID configuration, subscription ownership, queue/schedule state, stale-event rules and failure/retry behavior without printing secrets.
5. Test permission denial, opt-out, foreground delivery, closed-tab delivery, and notification navigation on supported browsers/devices. Real iPhone acceptance needs a suitable deployed HTTPS app and the required installed web-app flow. Keep real-device and closed-tab claims pending until observed. Pushing, deployment and configuration changes remain separately authorised actions.
