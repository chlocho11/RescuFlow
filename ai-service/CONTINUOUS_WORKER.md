# Continuous SOS processing: optional local fallback, not activated

**Current choice:** the owner selected Cloud Run free-tier preparation. See [CLOUD_RUN_SETUP.md](CLOUD_RUN_SETUP.md). The local files below remain an optional fallback and were not activated.

1 December 2026. The real Citizen-browser → one paid inference → saved Admin
analysis → approval → Citizen Track flow has passed. This document covers the
next operational increment. No ongoing spending or hosting subscription is
approved merely by preparing these files.

## Free and paid hosting choices

| Route | Hosting | Behaviour |
| --- | --- | --- |
| Local Docker | US$0 hosting, plus your electricity/internet | Prepared below. Laptop awake, Docker running, internet available. |
| Request-triggered Cloud Run | Expected within the free allowance for light capstone testing; not guaranteed zero total bill | Proposed alternative. Wakes for saved SOS, scales to zero. Billing account required; builds, image storage, secrets and network traffic need separate cost checks. |
| Continuous Render worker | US$7/month small compute + US$0.25/month 1 GB persistent disk, before tax/overages | Optional paid alternative, not created. |

Verified official sources on 1 December 2026:
[Cloud Run pricing](https://cloud.google.com/run/pricing),
[Google free-tier billing requirement](https://docs.cloud.google.com/free/docs/free-cloud-features),
[Render compute example](https://render.com/articles/set-up-self-hosted-github-actions-runners-on-render),
[Render disk pricing](https://render.com/pricing), and
[Render free-service sleeping](https://render.com/docs/free).

Cloud Run request-based free allowance includes 2 million requests, 180,000
vCPU-seconds and 360,000 GiB-seconds per month, aggregated by billing account.
These allowances do not make an idle continuous polling process free. A
request-triggered version needs a trusted wake-up/dispatcher and durable
database-backed spending reservations; do not place this file-backed allowance
on Cloud Run's ephemeral filesystem or treat the local worker as a serverless
deployment. That request-driven adaptation is prepared separately in CLOUD_RUN_SETUP.md and is not deployed.

## Suggested API allowance (awaiting owner approval)

- Pinned model: `gpt-5.4-mini-2026-03-17`.
- Proposed test window: US$1 before tax, at most 100 requests, and an explicit
  expiry chosen on approval. No automatic monthly renewal.
- Each request reserves US$0.03 **before** contacting OpenAI. Known returned
  usage replaces the reservation with its calculated charge. A timeout,
  missing usage or lost reply retains the entire US$0.03 reservation.
- Processing stops before another claim when fewer than US$0.03 remain,
  the call limit is reached, or the allowance expires. Actual usage can thus
  stop below the nominal ceiling. Oversized requests are blocked, not truncated.
- One primary call per SOS input version; no SDK/HTTP paid retries. Opening
  Admin, expanding details, polling the queue and approving use no model calls.
- Previous browser test cost US$0.0009525 (454 input/136 output tokens).
  At that same message size 100 calls would be about US$0.09525, an estimate,
  not a guarantee for arbitrary messages. The proposed US$1 guard is the limit.
- Published rates used: US$0.75 input / US$0.075 cached input / US$4.50 output
  per million tokens. [Official model pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini).

This allowance covers only calls made by this single guarded runtime. Other
scripts, API keys, projects, taxes, hosting and unrelated Google/Supabase usage
are outside it. Dashboard alerts are additional monitoring, not this guard.

## Prepared local architecture

The Citizen and Admin frontends continue using hosted Supabase. One container
polls the existing private submission queue and uses the existing trusted
claim, evidence seal, failure and finish commands. Authenticated FastAPI runs
inside that container on loopback with an ephemeral token. No service port,
browser-to-AI call, new application database, migration or framework is added.

The budget file contains only the immutable allowance and usage reservations,
not reports or secrets. An exclusive process lock permits one worker per
persistent volume. A missing/corrupt file or changed allowance fails closed;
ordinary restart never initializes or replenishes spending. Run exactly one
worker and never a parallel historical harness or replica. A separate host or
copied volume is not a distributed budget and must not run concurrently.

The Docker context is allowlisted. Existing server keys are injected at runtime,
never copied into the image. Existing JPS manual snapshots retain their original
timestamps and may be stale; this increment does not fetch or refresh them.

## Setup after approval only

Keep existing keys in the ignored `ai-service/.env`. Add only the approved
runtime values; never put credentials in `VITE_*` or post the file in chat:

```dotenv
AI_RUNTIME_ENABLED=true
AI_BUDGET_ID=<unique-approved-window-id>
AI_BUDGET_USD=<approved-USD-ceiling>
AI_BUDGET_MAX_CALLS=<approved-call-limit>
AI_BUDGET_EXPIRES_AT=<approved-aware-UTC-expiry>
AI_POLL_SECONDS=30
```

The existing `OPENAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and
`AI_SUPABASE_PROJECT_REF` are required only for `--run`. No stored FastAPI
token is needed; this runner generates its own internal token. The historical
pilot enable flags do not activate this separate runtime.

From the repository root, these commands are a runbook, not evidence of activation:

```powershell
# Build/default check do not call the provider or change hosted settings.
docker compose --env-file ai-service/.env -f ai-service/compose.worker.yaml build
docker compose --env-file ai-service/.env -f ai-service/compose.worker.yaml run --rm --no-deps sos-ai-worker --check

# Initialize the approved persistent allowance ONCE. Existing state is refused.
docker compose --env-file ai-service/.env -f ai-service/compose.worker.yaml run --rm --no-deps sos-ai-worker --initialize-budget

# Start only after the separate hosting/spending decision is approved.
docker compose --env-file ai-service/.env -f ai-service/compose.worker.yaml --profile approved-ai up -d
docker compose --env-file ai-service/.env -f ai-service/compose.worker.yaml logs --tail 30

# Stop cleanly: pauses intake before stopping private FastAPI.
docker compose --env-file ai-service/.env -f ai-service/compose.worker.yaml stop
```

`--env-file` is necessary: a Compose service's `env_file` does not supply YAML
interpolation. The checked-in default is disabled. Never use `down -v`, delete
the budget volume or copy it to restart an allowance. Renewal is a separate
owner-approved policy and operation.

While the worker is running, it holds the ledger lock. View its emitted safe
states/logs; the separate `--status` command can read a stopped worker's ledger.
An exhausted or uncertain worker pauses and waits for an operator instead of
restarting paid work. If pause cannot be confirmed, inspect the hosted switch
through trusted access before running anything else.

## User test and acceptance boundary

After approved activation, sign in as Citizen at
[SOS](http://localhost:5173/sos), confirm a public test location, use test contact
details and start the description `TEST ONLY —` for a labelled test. Ordinary
text is supported too; there is no prefix restriction in this runtime. Submit
once; the original and receipt save independently of AI. The worker normally
notices the queue within 30 seconds, then makes one bounded call. Open the
new reference through the signed-in [Admin SOS queue](http://127.0.0.1:5174/admin/sos).

Review the cleaned message, source/form comparisons, expandable original and
honest evidence coverage before approving. AI failure or budget exhaustion must
leave manual review available. Check Citizen Track for confirmed approval.

Preparation/offline/container checks are distinct from an actual activated
runtime test. No continuous live session is claimed until separately activated
and verified. The previous actual browser success remains documented in
[its report](../docs/reports/2026-12-01-citizen-ai-browser-success.md).
