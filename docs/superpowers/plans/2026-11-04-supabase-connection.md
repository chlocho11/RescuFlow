# Supabase connection and registration migration plan

Owner authorised completing setup, explaining steps and committing related changes.
Existing registration data and billing must be preserved; destructive cutover is
separate. UI styling and unrelated main.tsx/Flutter/DOCX edits remain untouched.

1. Inspect existing cloud state, custom role, local client and linked project.
2. Provision the dedicated Firebase credential directly into Supabase secrets.
   Temporarily grant policy-management access only if needed, relax only the
   RescuFlow project key-creation rule, then restore policy/access in finally.
   Never log credentials, persist them in source or commit them.
3. Replace firebase-access example with a tested handler: manually verify Firebase
   RS256 signature, issuer/audience/project, expiry and verified email. Read the
   current Firebase user to reject disabled/revoked identities; preserve claims,
   assign only authenticated to the caller, reject unexpected input. CORS is not
   authentication. Use bounded network calls and sanitized errors.
4. Deploy and test invalid/valid tokens and fresh role claims with disposable live
   accounts. Wire a reusable frontend access helper and test account-switch races.
5. Inventory old registration counts/files without printing private records. Design
   SQL equivalents of existing approved records, restrictive text-UID RLS/private
   buckets and trusted registration commands. Preserve facts/status/documents.
6. Migrate/test existing registration data and files before switching the adapter.
   Use server transactions/leases to retain duplicate prevention and immutable
   document finalisation. Test server validation, cross-user denial, pending status,
   retries, invalid files and cleanup; retain rollback to old resources.
7. Build/lint/focused frontend tests, Deno unit/checks, live security checks and
   browser checks when the browser runtime is available. Review before commits.
8. Update setup checklist and implementation docs with evidence and limitations.
   Commit only related reviewed files. Do not disable Firebase billing or delete
   old resources as part of this setup.

The first reviewable deliverable is the working Firebase-Supabase access bridge.
Later application features (Admin provisioning, approval, missions, SOS and AI)
remain unimplemented unless separately authorised.

## Execution evidence

Completed: secure credential transfer, project-policy/IAM restoration, live access
bridge, registration schema/RLS/private buckets, server registration commands,
frontend adapter and migration verification. Existing one Citizen, one Volunteer
and two files (63,480 bytes) preserved; source data retained. Seven Deno and 29
focused frontend tests passed, build/lint passed, SQL/live security checks passed,
and npm audit reported zero frontend vulnerabilities after compatible patches.
Review-found uppercase UUID cleanup bug was reproduced and fixed. Related work
was committed in separate connection, rollback-reference and migration increments.

Remaining: actual browser/phone acceptance (automation connectivity failed), Admin
and rescue features, Realtime UI subscriptions, and separately authorised old
resource retirement/billing review. Do not report those as complete.
