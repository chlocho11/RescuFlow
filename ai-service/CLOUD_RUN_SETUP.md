# Cloud Run SOS AI — active deployment

Updated 1 December 2026 after owner approval and live acceptance.

The backend is deployed in Google Cloud project `rescuflow`, `us-central1`, service `rescuflow-sos-ai`. Citizen and Admin continue using the existing hosted Supabase database from their localhost frontends. **No local Python worker is needed.**

## Current flow

Citizen saves original SOS → private Supabase queue → post-commit wake with public project anon JWT → JWT-verified `sos-ai-wake` Edge forwarder → private bearer-authenticated Cloud Run worker → authenticated internal FastAPI message extraction → app comparisons → validated saved assessment → Admin review/approve/reject.

The wake body is `{}` and contains no report/location/contact data. Supabase's pg_net queue is platform-owned and publicly readable by database roles, so it must contain only the intentionally public anon JWT. The private Cloud Run dispatch token and Supabase service key stay in server environments. SQL rejects non-anon/mismatched-project tokens; the Edge gateway verifies the JWT signature. Edge uses `SOS_AI_PUBLIC_ANON_JWT` explicitly, since its platform anon alias may differ.

The minute recovery job `rescuflow-sos-ai-recovery` checks missed wakes, throttled bursts and expired leases. One attempt per saved input version and a unique reservation per job prevent paid retries. Opening/refreshing Admin reads saved results without a model request. Failed AI never removes the original or blocks manual review.

## Approved allowance

- US$1 total before tax, **100 calls maximum**, expiry **28 January 2027 at 23:59 MYT** (`2027-01-28T15:59Z`), whichever stops first. No automatic renewal or paid retries.
- Model pinned to `gpt-5.4-mini-2026-03-17`.
- Supabase atomically reserves US$0.03 before provider HTTP. Known usage replaces that reservation; unknown usage retains the full amount. Another request is blocked if it cannot reserve US$0.03, if the call cap is reached, or after expiry.
- First cloud test: US$0.001074, 454 input / 163 output tokens, one call. Balance at verification: US$0.998926 and 99 calls. Later owner tests change that balance.
- This guards only this runtime's calls, not tax, other API clients/keys or hosting charges.

## Hosting and resources

Request-based CPU, minimum 0 / maximum 1 instance, concurrency 1, CPU 1 / 512 MiB, request timeout 120 seconds, processing deadline 75 seconds, no persistent disk. A dedicated runtime service account has scoped access to three Google server secrets. The Edge forwarder has separate namespaced server configuration.

Cloud Run's compute should stay within the shared free allowance at this capstone volume. Build, image storage, secret access or network charges remain possible; actual hosting cost is not guaranteed zero. See [Cloud Run pricing](https://cloud.google.com/run/pricing) and [model rates](https://developers.openai.com/api/docs/models/gpt-5.4-mini). No paid Render subscription was created.

Only hosted migration **202612010001** and its approved transport correction were applied. History contains 25 versions; unrelated chat/retired-landmark migrations remain untouched. The correction is appended to the same migration's execution history, preserving the original statement. Only `sos-ai-wake` was added; other Edge functions were not redeployed.

The checked-in `cloudrun.service.yaml` remains an inactive reusable template. Actual reviewed deployment settings are recorded in the linked evidence below; do not blindly replace a running service with an unresolved template. `Dockerfile.cloud` runs the cloud endpoint; the separate local polling Dockerfile is an optional inactive fallback.

## Try it

1. Sign in as Citizen at [localhost SOS](http://localhost:5173/sos).
2. For tests, use a public test location, dummy contact details and a description starting `TEST ONLY —`. Confirm the location and submit once. Ordinary SOS text is supported as well.
3. Open the signed-in [Admin queue](http://127.0.0.1:5174/admin/sos), select the reference and read the saved cleaned message, combined facts and expandable original. Refresh the assessment if the page was already open.
4. Review and approve/reject normally. Citizen Track reflects the confirmed decision.

The first request after idle may require a cold start; recovery checks missed wakes once a minute. The one accepted cloud test used the same queued case after the transport correction, without resubmission or paid retry. Future model messages can still fail validation and require manual review.

[Actual cloud acceptance report, output, cost and phone screenshots](../docs/reports/2026-12-01-cloud-sos-live.md).

## Operational controls

Never place provider/service credentials in `VITE_*`, Git or browser storage. Cloud secrets contain the provider key, Supabase service-role key and private dispatch token. Edge namespaced settings are `SOS_AI_CLOUD_URL` (base origin), `SOS_AI_BUDGET_ID`, `SOS_AI_DISPATCH_TOKEN` and the intentionally public `SOS_AI_PUBLIC_ANON_JWT`. Keep Edge `verify_jwt=true`.

Budget ID: `sos-cloud-20261201`. Private status command: `read_sos_ai_runtime_budget(text)` via service/operator access. Browser roles cannot read or change allowance tables or reserve funds.

To stop new processing through trusted operator access: disable the private wake and intake settings, then disable the named budget and cloud runtime. A provider request already in flight cannot be recalled. Keep originals and reservation history; do not delete accounting rows, raise limits or renew without owner approval. Admin manual review remains available.

Evidence coverage currently shows 0/4 for stale/missing monitoring sources. This is independent of successful message cleanup and does not label a report genuine/fake. Live JPS retrieval/coverage and broader model evaluation remain separately tracked work.
