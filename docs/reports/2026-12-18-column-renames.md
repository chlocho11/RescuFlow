# Descriptive database columns — 18 December 2026

## Implementation

Commit `86581fa` on `main` implements the owner-approved mapping in `supabase/column-renames.json`. The forward migration is `202612180001_descriptive_column_names.sql`. Hosted read-only preflight identifies **142 existing columns** to rename. The optional historical landmark table is absent in the hosted project and is skipped; no missing historical migrations are applied.

Table names, attributes, JSONB members, stored values, data types, defaults, constraints, relationships, RLS, grants and business rules are retained. Existing RPC argument names, declared return columns and JSON response keys remain compatible. PostgreSQL constraint/index identifiers are intentionally retained. Firebase identity columns are explicitly distinguished from the operational Volunteer ID.

Updated dependencies include Citizen/Volunteer onboarding and profile reads, Citizen SOS tracking and private photos, Admin SOS/Volunteer queries, weather readers, six Edge Functions (`registration`, `monitoring-admin`, `location-forecast`, `weather-refresh`, `citizen-push`, `sos-ai-wake`), Python persistence, and current operational/test scripts. Historical migrations and historical setup helpers are unchanged. PostgREST aliases retain application-facing models.

The migration guards inspected routine revisions by source hash. Exact deployed routine variants are retained instead of overwriting them with different local historical behavior. The operator script audits by default and requires a separate explicit apply argument. It checks committed source, locks application tables during the transaction, compares normalized hashes of all stored rows, verifies column metadata and security/contracts, and records only this migration. Any invariant failure rolls back the transaction.

## Verification actually performed

- Both web production builds pass, including a second build from an isolated export of commit `86581fa`. Existing bundle-size/dynamic-import warnings remain.
- Focused frontend suite: 39 tests pass.
- Sender/capture Edge suites: 58 tests pass; AI wake-handler suite: 26 tests pass.
- Full Python suite: 302 tests pass; one existing Starlette/httpx deprecation warning.
- Exact schema mapping applies in disposable PostgreSQL.
- Synthetic SOS, assignment, assessment and notification values survive the rename unchanged. Column types, defaults, nullability, constraints, RLS and grants remain unchanged.
- Exact operator transaction passes a disposable PostgreSQL rehearsal, including migration-history insertion and row/catalog comparisons.
- All 108 exported hosted routines replay locally and accept the migration. Hosted-routine differential regression: 20 suites pass before and after; five existing fixture/environment failures remain identical. Full local migration differential regression: 19 pass before and after; six existing fixture/environment failures remain identical. No newly failing suite.

Unchanged baseline failures are: `local_flood_risk.sql` (stale-warning assertion), `monitoring_notifications.sql` (fixture row missing), `monitoring_publish_pps.sql` (assertion), `volunteer_approval.sql` (mock storage schema permissions), and `weather_push.sql` (missing cache fixture). The local-only sixth is `citizen_sos_missions.sql`, whose expectation differs from the later optional local approved-case projection. These are not reported as passing tests.

During local verification no hosted mutation or provider call was performed. During deployment no AI provider call, notification test send, paid retry, billing configuration change or resource deletion was performed. Existing unrelated UI changes remain outside the commit and isolated release.

## Deployment and hosted verification

Owner explicitly approved Cloud Build, the existing worker image update, and normal build/storage charges. Cloud Build's default identity lacked source-read permission; its legacy identity could not be selected. No IAM permissions changed. The same minimal committed context was built locally with Docker and uploaded to the existing Artifact Registry repository.

- Applied only migration `202612180001`: 142 hosted columns renamed. Every stored application row was checked by normalized hash inside the transaction; types, defaults, constraints, RLS, grants and RPC contracts were preserved. Unrelated migration history remained unchanged.
- Deployed exactly six affected Edge Functions, plus the isolated committed User/Admin Hosting release from `86581fa`. Unrelated working-tree UI edits were excluded.
- Worker revision `rescuflow-sos-ai-00007-xv2` serves 100% of traffic. Image digest: `sha256:f2856fe2327d1ea1e49250c96702f3e4029db2da6cc22e3a14517c34fdff893d`.
- The staged revision specification matched the prior service for environment/secret references, command/arguments, resources, service identity, timeout, concurrency and scaling. Only the image and automatically generated container/revision metadata changed.
- Worker health returned HTTP 200 / `configuration_ready`. Served User/Admin HTML, hashed assets, push worker and manifest matched the isolated release.
- All 12 hosted synthetic rollback-only suites passed: registration security; SOS security, photos, review, progress and push; AI jobs, security and preparation; priority review; mission communication; application notifications. The notification suite's reviewer-count assertion was scoped to its synthetic recipient because production has multiple reviewers. No application logic was changed for the test.
- Four existing schedules and the original wake flag were temporarily paused, then restored. No queued/processing AI job existed at cutover. No provider call or notification send was used for testing, and no test records persisted.

Final hosted verification passed: all 142 column names checked; 38 permitted direct REST projections succeeded; three internal RPC-only tables retained their existing restrictions. AI allowance, intake settings, wake settings and all four schedule definitions/states matched the pre-deployment checkpoint exactly. Anonymous notification tables/feed returned 401 and the trusted metadata read returned 200. A transient management-API transport failure cleared on retry. The initial all-table REST check was corrected to respect existing direct-read grants; no access grant was expanded. Signed-in browser interaction and real-phone notification delivery were not newly tested; the 12 workflow suites are controlled hosted database checks, not physical-device acceptance.
