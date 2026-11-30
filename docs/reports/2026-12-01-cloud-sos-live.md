# Hosted SOS AI activation and actual Citizen acceptance — 1 December 2026

## Result and current operation

Cloud Run SOS processing is deployed and active under the owner's explicit US$1 before-tax / 100-call allowance through **28 January 2027, 23:59 MYT**. No paid retries. The same existing Supabase original-save, approval, priority and mission boundaries remain in place. No frontend deployment or Git push was performed; the reviewed container image was uploaded for the authorised backend deployment.

- Google project `rescuflow`, region `us-central1`, service `rescuflow-sos-ai`, ready revision `rescuflow-sos-ai-00002-zg2`.
- Request-based CPU; min 0/max 1 instance; concurrency 1; CPU 1 / 512 MiB; HTTP timeout 120 seconds and worker processing deadline 75 seconds.
- Dedicated runtime identity with scoped access to three server secrets. No provider/service key in frontend, source, screenshots or this report.
- Applied only migration version `202612010001`; hosted history increased from 24 to 25 entries. The chat/retired-landmark migrations remain unapplied. Applied the separately approved transport correction within the same version, retaining the original statement and appending the correction in migration history.
- Only the named `rescuflow-sos-ai-recovery` minute schedule was added. Latest trusted read confirms it active and its most recent execution succeeded.
- Database intake, wake configuration and the exact approved budget are enabled. No old local AI worker runs alongside Cloud Run. New localhost submissions can be processed without a local Python service.

## Exact live test

One signed-in Citizen form submission, reference **c7460d9d-87fb-4897-84de-540c93cdce7c**. Public test location: Sunway University. Synthetic contact name `TEST ONLY Cloud Citizen` and dummy phone. Selections: trapped by floodwater; four people; Knee to waist; Child; optional reported urgency left blank.

Original:

> TEST ONLY — tolong, kami traped dlm rumah, 4 org semua incl 1 budak. air paras lutut, need rescue pls.

Actual saved cleaned message:

> The caller says they are trapped in a house. There are 4 people in total, including 1 child. The water is knee-deep. They need rescue.

The signed-in Admin Rescue details card showed **4 people**, **1 child**, **knee-deep** from the message and **Knee to waist** from the form, labelled **Within selected range**. The original expands separately. High priority came from the existing trusted engine; Admin kept the assessment and approved through the normal button. Approval and analysis survived reload. Citizen Track displayed Approved (05:46 MYT), Awaiting a Volunteer and Assigned pending. No mission was assigned or completed in this increment.

At 375 × 812, document width was 360 px, with no horizontal overflow. Original expansion, approval and reload were exercised through the actual signed-in app. Screenshots are browser viewport evidence, not a physical-phone test.

Trusted reads confirmed **one succeeded job attempt, one saved assessment, and one settled provider reservation**. Actual token usage: **454 input + 163 output = 617 tokens**. Calculated before-tax provider cost: **US$0.001074**. Remaining allowance at the read: **US$0.998926 and 99 calls**, subject to the US$0.03 reservation needed before any further request. No paid retry, no second SOS and no job reset were used.

## Dispatch correction and acceptance boundary

The original database wake intentionally refused dispatch: hosted pg_net transport tables grant PUBLIC access, and the non-superuser `postgres` operator cannot revoke a grant owned by `supabase_admin`. The initial migration's attempted revocation did not alter those ACLs. At that stage the report remained queued and provider attempts/cost were zero. No private Cloud Run bearer token was placed in the network queue.

The owner separately approved a small `sos-ai-wake` Edge forwarder. The final transport sends only a fixed Edge URL, `{}` and an intentionally public project anon JWT. SQL checks its anon role and matching project before enqueue; the Edge gateway verifies its signature. Private Cloud Run authentication and service-role access stay inside server environments. The function has `verify_jwt=true`, strict empty-body handling, metadata-only budget/queue gates, fixed outbound targets, no CORS, no upstream content in responses and no retries.

A hosted runtime anon-key alias differed from the selected legacy JWT. Added and tested the explicit public `SOS_AI_PUBLIC_ANON_JWT` binding instead of trusting that alias. Live unauthenticated requests returned 401; a valid project JWT with invalid body returned 400. The function also recognises expired processing leases so recovery can trigger existing no-retry cleanup.

After those checks, resumed the **same queued report** using the approved database wake function. Its first model request succeeded. The original after-insert notification had occurred before the transport correction, so this single live case proves saved queue → secure wake → cloud AI → Admin approval; a second fresh post-fix form submission was not added just to repeat paid testing. The after-insert path and recovery gates passed rollback tests, and the live minute recovery schedule ran successfully. New input/model accuracy and cold-start latency are not universally guaranteed by this one test.

The Cloud Run enable command exceeded its CLI wait, but independent service readiness, environment checks and live probes confirmed the enabled revision completed successfully. No duplicate enabled revision or paid call was created to handle that wait timeout.

## Verification and remaining limits

- 276 offline Python AI checks passed during preparation; Python runtime source/image was unchanged in this activation increment.
- **26 forwarder tests passed**, including exact public-key binding, secret confinement, budget/empty-queue gating, expired-lease recovery, body/auth checks, fixed destinations and no retries. Strict TypeScript check passed.
- Expanded local PostgreSQL rollback suite passed: role isolation, lease/version/review guards, reservations/settlement, dollar/call/expiry limits, public anon-only dispatch and preservation of the original after wake failure. No local test records or Vault values retained.
- Cloud Run live probes passed health, denied unauthenticated requests, invalid-body rejection and preactivation disabled-budget blocking; no model calls for those probes.
- Actual signed-in Citizen and Admin flow, saved result, original expansion, 375 px layout, approval/reload and Citizen Track checked as described above.
- Real simultaneous database-session races, a physical phone, recovery after an actual provider timeout, broader held-out multilingual accuracy and final cloud hosting bill were not newly tested.
- Monitoring evidence coverage is **0/4** because the approved packaged JPS/manual observations and warning context are stale/missing. This does not stop cleanup or manual approval, and does not establish a report is genuine/fake. No preparation suggestion was shown for this output.
- One new labelled synthetic hosted report is retained, approved and awaiting a Volunteer. Existing records and unrelated UI edits were preserved. No deletions or unrelated migration/function deployments.

## Where to try and inspect

[Citizen SOS](http://localhost:5173/sos) → submit a labelled test once → [Admin SOS queue](http://127.0.0.1:5174/admin/sos). Sign in with the corresponding authorised roles. The first request after idle may need a cold start; missed wakes are checked once a minute. Manual review remains available if AI fails or allowance is exhausted.

[Actual Admin result](http://127.0.0.1:5174/admin/sos/c7460d9d-87fb-4897-84de-540c93cdce7c) · [Citizen Track](http://localhost:5173/track).

Evidence: `evidence/2026-12-01-cloud-sos/deployment.json`, `trusted-result.json`, `preactivation-checks.json`, and the three Admin phone screenshots. Secret-bearing operator files remain ignored and are not part of the evidence commit. Cloud hosting is configured for free-tier use, but actual build/storage/secret/network charges are not asserted to be zero.

Local implementation commit: `56e8878` (secure forwarder and regression fixes). Deployment/evidence record is committed separately.
