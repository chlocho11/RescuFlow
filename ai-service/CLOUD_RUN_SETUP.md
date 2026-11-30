# SOS-triggered Cloud Run: ready for deployment review, not activated

1 December 2026. Owner selected Cloud Run's free tier. This preparation does not
approve deployment, a hosted migration, scheduler activation or ongoing API use.

## What will happen after activation

Citizen on localhost submits → hosted Supabase saves the original and queues AI
work → after commit, a private database wake calls authenticated Cloud Run →
the worker claims the saved case → authenticated internal FastAPI cleans and
extracts the SOS → app rules compare form selections → Supabase saves the
validated result → signed-in Admin sees it and approves/rejects normally.

The browser never calls OpenAI or the Python endpoint. Your laptop only needs
to run the frontends; the cloud worker runs independently. Cloud Run processes
the request fully before responding and scales to zero when idle. It is not an
always-polling daemon and needs no disk or additional application database.

A new queue entry requests a wake immediately. A separate once-a-minute
Supabase recovery job handles throttled bursts and missed/cold-start wake-ups.
Repeated delivery cannot repeat a paid assessment: existing job claims permit
one attempt, and each job can reserve paid usage only once. A failed/uncertain
provider request is never automatically retried. Manual Admin review remains
available. Wakes contain `{}` only, never the Citizen report or location.

## Costs and proposed allowance

| Item | Expected cost for light testing | Proposed limit |
| --- | --- | --- |
| Cloud Run request-based compute | Within free allowance; no fixed monthly service fee | Minimum 0, maximum 1 instance, concurrency 1, 1 CPU / 512 MiB, 120-second request timeout |
| Builds, image storage, secrets, networking | Often covered by free allowances; small charges remain possible | One small image/service and three secrets; check shared project/account usage before deployment |
| OpenAI gpt-5.4-mini | Last real call US$0.0009525; 100 similar messages roughly US$0.10 | Proposed US$1 total before tax, at most 100 calls, expiry 28 January 2027 at 23:59 MYT (15:59 UTC), no renewal |

The API limit is a proposal, **not yet approved**. The runtime reserves US$0.03
in a locked Supabase transaction before contacting the provider. Known usage
replaces the reservation with its calculated charge. Unknown/lost replies keep
the full reservation. Processing stops when another US$0.03 cannot be reserved,
the call cap is reached or the allowance expires. A successful Admin refresh
reads saved results without a model request. Other clients/scripts/keys and tax
are outside this runtime's allowance.

Cloud Run's request-based free tier currently includes 2 million requests,
180,000 vCPU-seconds and 360,000 GiB-seconds per month, shared by billing account.
For illustration, 100 requests using a whole 75 seconds each would consume
7,500 CPU-seconds and about 3,750 GiB-seconds at 512 MiB. This is an estimate,
not a zero-cost guarantee: starts, recovery requests and other workloads count
too. `us-central1` is the proposed region to align with the documented free-tier
and North American network allowance. No region has been deployed.

Official sources checked 1 December:
[Cloud Run rates/free allowance](https://cloud.google.com/run/pricing),
[free-tier billing requirement](https://docs.cloud.google.com/free/docs/free-cloud-features),
[model rates](https://developers.openai.com/api/docs/models/gpt-5.4-mini),
[request CPU settings](https://docs.cloud.google.com/run/docs/configuring/services/cpu),
[database webhooks](https://supabase.com/docs/guides/database/webhooks),
[Supabase Cron](https://supabase.com/docs/guides/cron).

## Read-only prerequisite audit

- Existing Google Cloud project `rescuflow` (RescuFlow), distinct from Maps
  project `flood-mobileapp` and the unrelated current CLI default. Every eventual
  command must explicitly target `--project=rescuflow`.
- Billing is already enabled. Cloud Run, Cloud Build and Artifact Registry APIs
  are already enabled. This audit did not enable/change any service or billing.
- Secret Manager was not in the enabled prerequisites list and needs enabling
  only after deployment approval.
- Hosted Supabase already has `pg_net`, `pg_cron` and `supabase_vault`. The new
  runtime budget tables are absent and intake is confirmed disabled. No hosted
  schema, secret, cron or activation setting was changed during preparation.

## Exact proposed deployment increment (approval required)

1. Apply **only** `202612010001_sos_ai_cloud_runtime.sql` to hosted Supabase.
   This adds private budget/reservation tables and service-only commands, a
   disabled wake configuration and an after-insert queue wake. It also removes
   browser/public access from pg_net request/response transport tables if they
   exist, because pending HTTP headers contain the dispatch credential. The
   unrelated pending chat/retired-landmark migrations must stay untouched.
2. In project `rescuflow`, enable Secret Manager; create one dedicated runtime
   service account, one image repository if needed, and three server secrets:
   provider key, Supabase service-role key and a newly generated dispatch token.
   Grant that service account access to **only those three secrets**, without
   broad project Editor access. Never print/commit values or use `VITE_*`.
3. Build with **`ai-service/Dockerfile.cloud`**, not the local polling Dockerfile.
   Push the reviewed image and use its immutable digest in
   `cloudrun.service.yaml`. The template explicitly runs `app.cloud_worker`.
   First deploy disabled with minimum 0 / maximum 1 instance and request-based
   CPU, no disk. There is no frontend deployment or code/key change needed.
4. The database must be able to reach the HTTPS service over the network. The
   application requires the private bearer token before accepting a wake or
   reading its body. There is no browser CORS or anonymous processing, and
   responses contain only state. Review the service's network/IAM exposure at
   deployment; network reachability does not replace this token check.
5. Store the exact HTTPS wake endpoint and matching token in Supabase Vault.
   Configure the private wake settings with those **Vault names**, budget ID
   and disabled state. Create the explicit approved budget as disabled.
6. With wake disabled, install the named minute recovery job using
   `scripts/activate-sos-ai-cloud-recovery.sql`. It enables nothing. Audit that
   no older worker is active and no unapproved pending jobs would be processed.
7. Only after the numeric allowance and deployment are approved: enable the
   cloud runtime, budget, wake and submission intake in the reviewed order.
   Submit one labelled synthetic Citizen SOS through localhost, verify one
   reservation/one model request/one saved analysis, then inspect Admin and
   Citizen Track. That first live test counts toward the approved allowance.

Application spending is global across request instances because reservation
and settlement use row locks in Supabase, not an ephemeral file. An expired
job, stale original, reviewed case, wrong lease or duplicate reservation cannot
reach inference. A settlement connection failure retains its full reserved
ceiling without discarding an otherwise valid response.

## Prepared files and verified boundaries

- `app/cloud_worker.py`: authenticated/bounded HTTP wake, one job, internal
  authenticated ASGI FastAPI assessment, 75-second processing deadline, no
  background work after the response.
- `app/cloud_store.py`: private budget read/reserve/settle commands bound to the
  claimed job and lease.
- `app/runtime_budget.py`: pinned model, request-size/token/cost preflight,
  durable reservation before provider HTTP, actual usage accounting and retry 0.
- `Dockerfile.cloud` and matching allowlist: no credentials, `.git` or broad
  repository copy. Local built image is not pushed or deployed.
- Migration plus rollback tests: private access, disabled defaults, lease/input
  guards, reservation/call/dollar/expiry/duplicate controls and wake behaviour
  with a recording SQL stub. No real HTTP was sent by these SQL tests.

The full AI suite, local rollback tests and offline container smoke tests are
predeployment verification. They do **not** establish live Cloud Run delivery,
cold-start latency, real cloud bill, simultaneous database-session race testing,
or an activated self-testing allowance. The existing successful Citizen-browser
test used the previous temporary local service and remains separate evidence.

## Stop and inspect after activation

Disable private wake and intake to stop new scheduling/claims, then disable the
budget and cloud runtime. A request already sent to OpenAI cannot be recalled;
its reservation remains accounted. Keep the budget/reservation audit and saved
originals. Suspending processing must not delete reports or remove manual review.
Do not delete accounting rows or raise/renew the allowance without approval.

Once active, use [Citizen SOS](http://localhost:5173/sos) and the signed-in
[Admin queue](http://127.0.0.1:5174/admin/sos). Start tests with `TEST ONLY —` and
use synthetic contact details; the actual runtime accepts ordinary SOS text too.
