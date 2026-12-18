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

No hosted write, migration application, external notification, new model call, paid retry, billing change or resource deletion was performed. Existing unrelated UI changes remain outside the commit and isolated release.

## Deployment status and blocker

**Not deployed. Hosted database and services remain unchanged.** The committed source expects renamed columns; a local frontend pointed at the old hosted schema is not a deployment acceptance test.

Automatic approval review rejected uploading the minimal committed AI build context to Cloud Build twice. Its stated reason was the AGENTS.md local-only AI restriction and possible hosted-build costs. A retry supplied the existing December hosted-worker approval and the owner's current deployment request, but the reviewer still required a new direct override. Do not bypass this rejection or apply a partial schema rollout that leaves the hosted worker incompatible.

Prepared release: ignored `.notification-test-runtime/column-release-86581fa/`, assembled Hosting assets and a minimal AI build context without environment files. No source archive was uploaded. Existing Cloud Run service is `rescuflow-sos-ai` in `us-central1`; preserve all environment, secret references, resources, command/arguments, scale limits and budget configuration when updating its image. The checked-in service YAML is an unresolved template and must not be applied.

Following explicit approval for Cloud Build/image-update charges, finish the coordinated rollout: build the existing worker's image, snapshot existing service configuration, briefly pause/restore only existing relevant schedules if needed, apply the atomic rename, deploy the six changed Edge Functions and committed Hosting assets, update the existing worker image, then verify schema, service configuration, REST projections, anonymous denials and served asset hashes. Preserve allowance and pending jobs. Signed-in user workflow, real-device push and live provider processing remain pending; do not infer them from local tests or health checks.
