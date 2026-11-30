# Saved SOS → AI → Admin setup

**1 December current state:** hosted SOS processing is active through Cloud Run and the JWT-verified Edge forwarder. The approved US$1 / 100-call allowance expires 28 January 2027 at 23:59 MYT, with no paid retries. The same saved Citizen case passed cloud inference, signed-in Admin approval/reload and Citizen Track. Earlier paused/local-only statements below are historical. [Current operational guide](CLOUD_RUN_SETUP.md) · [Actual acceptance](../docs/reports/2026-12-01-cloud-sos-live.md).

**Latest update, 30 November:** `202611300001` is applied and server-only configuration is prepared. Following the preserved first failure and offline correction, a **separately approved** real request passed saved-result validation and signed-in Admin approval for US$0.000792 before tax. [Successful live acceptance](../docs/reports/2026-11-30-corrected-live-sos-success.md). Intake is paused after that one-call allowance; the temporary service stopped and no general ongoing processing is active. Earlier checkpoint text below records the original prepared state.

Implementation checkpoint: 30 November 2026. **Prepared and verified locally; not activated for hosted Citizen submissions.** No new provider request was made for this increment.

## Flow

1. The existing trusted Citizen command validates and saves the original SOS and confirmed location. Its idempotent receipt remains unchanged.
2. When the private intake setting is enabled, an after-save trigger queues one private job per saved input version. No AI call occurs in the submission transaction. Existing historical reports are not automatically enqueued.
3. A trusted server worker claims a pending current-version job. Contact and location stay outside the report sent to FastAPI; the location sidecar is used only by the trusted monitoring selector.
4. The worker reads existing cached warnings and the approved local/manual JPS snapshots. It preserves actual source times, distinguishes stale/missing evidence, and seals the evidence snapshot against the claimed input version. No new feed retrieval is introduced.
5. The worker calls the existing authenticated, loopback FastAPI `/v1/assess-sos` endpoint in `message-only` mode. FastAPI sends only redacted SOS text to the model for faithful English cleanup and excerpt-backed extraction. Application code compares the saved form values and derives approved source-backed signals/preparation. PostgreSQL remains the priority engine.
6. The worker validates the result and input hashes, then saves it through the private completion command. One attempt per submission version; provider errors and uncertain writes do not trigger paid retries.
7. Admin reads the saved result. Coverage appears first, analysis left/evidence right on desktop, stacked on phones. Original text and manual approval remain available after AI failure. An override requires a reviewer reason and the decision is confirmed by the server.

## What is ready

- Draft migration: `supabase/migrations/202611300001_sos_ai_submission_queue.sql`.
- Service worker: `ai-service/app/submission_worker.py` and bounded runner `scripts/run-sos-ai-worker.py`.
- Default-off private `sos_ai_submission_settings` table. Browser roles cannot change activation or claim jobs.
- Legacy pilot claim restricted to `origin='pilot'`; automatic submissions use the separate claim path.
- Local normal-submit, idempotency, success, failure/manual approval, input changes, expired leases, role restrictions and legacy regression checks.
- The full path is exercised by `scripts/test-sos-submission-ai-flow.py`, using a controlled provider through authenticated loopback FastAPI, a local database rollback, and a private Admin read.

## Activation requirements — separate approval

The owner subsequently approved and applied the fourth migration and two separate one-call synthetic live allowances on 30 November. The latest passed. Both allowances are consumed; intake is paused and further provider runs require a fresh numeric allowance.

1. Completed: applied **only `202611300001`** to the intended project. It defaults to disabled and performs no historical enqueue or provider call. Existing chat/retired-landmark migrations remain excluded. Do not reapply it.
2. Configure the trusted local/server worker with the following **server-side** environment names. Never use `VITE_*`, print values or commit real credentials:

```dotenv
SUPABASE_URL=https://hakzfybequdjnkczexhy.supabase.co
AI_SUPABASE_PROJECT_REF=hakzfybequdjnkczexhy
SUPABASE_SERVICE_ROLE_KEY=<server-side value>
AI_SERVICE_URL=http://127.0.0.1:8000
AI_SERVICE_TOKEN=<same private token as FastAPI>
AI_SERVICE_TOKEN_EXPIRES_AT=<future timezone-aware timestamp>
AI_ASSESSMENT_MODE=message-only
AI_SUBMISSION_WORKER_ENABLED=false
AI_PROVIDER_ENABLED=false
OPENAI_MODEL=<approved model>
OPENAI_API_KEY=<server-side value>
```

The existing ignored `ai-service/.env` is a server-only place for these values. The runner reads the process environment; it does not automatically load `.env`. Load the file through the established trusted server launcher or export environment variables locally without printing them. Do not place a service-role key in either frontend configuration.

3. Obtain a new numeric provider allowance and perform the real model request preflight. The runner bounds job attempts, **not dollars**. Its execute flag and provider enable flags are deliberate operator gates, not evidence of owner spending approval. Do not start an enabled provider service under an unapproved allowance.
4. After approval, start authenticated FastAPI in message-only mode, enable the private intake setting via a trusted application/database command, and run the bounded worker with an explicitly approved maximum job count. A process on the developer's computer must stay running for this local-server arrangement; the browser cannot call it or start it. Hosted always-on execution remains a separate deployment decision.

```powershell
# Always safe: offline configuration preflight, no claim or network request.
ai-service/.venv/Scripts/python.exe scripts/run-sos-ai-worker.py

# Only after deployment, activation and numeric provider approval:
ai-service/.venv/Scripts/python.exe scripts/run-sos-ai-worker.py --execute-approved-run --max-jobs 1
```

Do not enable intake long before a worker is available: reports saved while intake is disabled are not backfilled automatically. The bounded runner stops at its job limit, idle limit or an uncertain command response. It does not install a scheduler or restart itself. Pausing intake prevents new claims; a call already in flight cannot be recalled.

## Acceptance boundaries

Local controlled tests establish orchestration, validation and review behavior. They do not establish fresh model accuracy, a real Firebase Citizen browser submission through this new queue, hosted service operation, actual two-worker concurrency, real-phone behavior or notification delivery. The proposed multilingual development/held-out evaluation still needs separate model spending approval.

No additional hosted report was created in this increment. Local test records and temporary schema/activation changes roll back. The two earlier hosted synthetic Admin cases remain as previously documented pending cleanup approval.
