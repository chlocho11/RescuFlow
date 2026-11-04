# Supabase migration — shared progress checklist

Firebase Authentication stays. Supabase replaces the application database,
private uploads and trusted commands. Realtime UI and future rescue features
remain separate increments. This checklist records evidence, not just file creation.

- [x] 1. Confirm architecture and update documents. Owner approved the migration
  and later authorised the agent to finish setup, deploy and commit related work.
- [x] 2. Create Supabase project `hakzfybequdjnkczexhy`.
- [x] 3. Enable Firebase third-party integration for `rescuflow`.
- [x] 4. Add frontend package, public environment settings and reusable client.
- [x] 5. Initialise CLI, sign in and link the hosted project.
- [x] 6. Create local access-function scaffold, subsequently replaced with real code.
- [x] 7. Verify frontend compilation. Deno extension is optional; tests/checks run
  using Deno CLI instead. Frontend build/lint passed.
- [x] 8. Deploy and test Firebase access bridge. Five backend security tests and
  four access-helper tests passed. Live invalid/unverified/verified token, claim
  preservation/refresh and idempotent retry checks passed; disposable users removed.
  Dedicated Google account has only user get/update permissions. Credential is in
  Supabase secrets. Temporary project exception and policy-management grant were
  restored/removed; inherited key-creation restriction is enforced again.
- [x] 9. Migrate Citizen persistence and connect the adapter. Owner-only RLS and
  trusted writes verified with SQL and live SDK checks. Existing one Citizen
  record copied and checked. Account-switch checks pass in frontend unit tests.
- [x] 10. Migrate Volunteer applications/files. One application and two files
  (63,480 bytes) copied; values/timestamps/status preserved and SHA-256 verified.
  Live tests passed for private uploads, one pending application, concurrent
  finalisation/retries, spoofed-file rejection, immutable submitted files, failed
  cleanup and canonical uppercase UUID input. Disposable test data removed.
- [ ] 11. Complete actual browser/phone acceptance. Backend live checks, SQL RLS,
  build/lint and focused tests are complete; browser automation timed out although
  local HTTP returns 200. Owner still needs to check Google/email login, saved
  profile retrieval and file selection/upload on an actual browser/phone. No live
  browser or email-delivery success is claimed. Firebase originals remain intact.
- [ ] 12. Retire replaced Firebase resources and review billing after separately
  authorised cutover and browser acceptance. Do not delete originals or unlink a
  shared billing account. Other Google projects/Maps/AI costs are separate.

## Current scope

Active user registration now uses Supabase tables/private buckets and deployed
Edge Functions. `onboardingFirebase.ts` and original Firebase cloud resources are
rollback references; reconciling new Supabase writes is required before rollback.
Admin auth/approval/Volunteer IDs, SOS/mission commands, Realtime subscriptions and
AI service hosting are not implemented by this migration. Free quotas and inactivity
pausing apply; this does not promise unlimited free or emergency-grade availability.

See `../supabase/README.md` for schema, credentials, migration evidence, commands
and remaining cleanup/retention limitations. Never share or commit secret values.
