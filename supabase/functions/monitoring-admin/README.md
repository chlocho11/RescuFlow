# Manual monitoring source boundary

`monitoring-admin` prepares private drafts and authenticates confirmed publication commands. Publishing requires the separate Admin confirmation flow; the Edge command calls the service-only database publication transaction.

- Publication POST `{action:'publish',draftId,commandId}` rechecks Firebase account state and current reviewer membership, then calls the service-only publication RPC with authoritative UID. It does not claim capture cooldown. Retries preserve the same command UUID for database idempotency.
- Preparation accepts POST `{action:'collect',kind:'water'|'rainfall'|'pps'}` or `{action:'import',kind,payload}`. Identity and extra command fields are rejected. Maximum request body: 1 MiB.
- Verifies Firebase JWT with the existing helper, checks the current user is enabled, email verified and not revoked, then checks current SOS reviewer membership. A service-only database claim imposes a cross-instance 60-second per-Admin cooldown before source requests or import preparation.
- Fetches only fixed official JPS/JKM endpoints, refuses redirects, limits each source response to 4 MB, never retries and starts no timers/schedules outside the manual request. Water has four workers, an 8-second per-request timeout, and a 45-second overall capture deadline. Rainfall and PPS share those request/deadline bounds. Failed PPS regions reject the entire capture.
- Bundled public catalogs anchor water/rainfall identities, names and coordinates. Parsers are filesystem-free copies of the established manual CLI parser bodies. Offline tests require those bodies and bundled catalogs to match the originals exactly; coordinate future parser/catalog changes.
- Validation allowlists public fields, verifies timestamps and measurement/threshold ordering, and merges prior published rows for partial failures and older observations without changing their original timestamps. Entirely failed water/rainfall captures reject preparation. Notification readings include only actual observations within the previous 30 minutes.
- PPS imports are always incomplete and retain absent prior entries. Only a successful full two-region collection can stage completeness. Older complete regional source observations reject preparation. Missing occupancy stays null. PPS is bounded to 500 merged shelters.

Configuration needed for a future authorised deployment: Supabase `verify_jwt=false` for this function because its own Firebase verification is authoritative; `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, existing `FIREBASE_SERVICE_ACCOUNT`, and allowed Admin origins in `ALLOWED_ORIGINS`. No secret is accepted from the client. Apply the monitoring publication migration before activation.

Run offline checks from the repository root:

```
node --test supabase/functions/monitoring-admin/*.test.mjs
```

The entry-point test transpiles and executes the actual TypeScript entry using offline transports. This is not a Deno deployment or live source acceptance test. No source retrieval, hosted writes, provider calls, or recurring collection is required by these tests.
