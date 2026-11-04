# Supabase migration — shared progress checklist

Keep this checklist current during the owner's hands-on setup. A checked item
requires the stated evidence; creating a file is not proof a connection works.
Architecture decision: Firebase Authentication stays; Supabase replaces the
application database, private uploads, application commands and realtime.
See `Supabase_Migration_2026-11-04.md` for constraints and migration gates.

## Setup completed

- [x] 1. Confirm architecture and update project documents. Owner confirmed;
  AGENTS.md, handover, READMEs and migration guide updated.
- [x] 2. Create the Supabase project. Owner reported creation; project reference
  `hakzfybequdjnkczexhy` supplied.
- [x] 3. Enable Firebase third-party authentication for `rescuflow`. Owner's
  dashboard screenshot confirmed enabled integration.
- [x] 4. Add the Supabase frontend package, public environment configuration and
  client file. Owner completed setup; build passed before the client was saved,
  so actual client/token connectivity remains unverified until step 8.
- [x] 5. Initialise Supabase CLI, sign in and link the hosted project. Owner
  terminal confirmed `Finished supabase link`.
- [x] 6. Create the local `firebase-access` function scaffold. Owner terminal
  confirmed creation. Generated example only; not deployed.

## Current and upcoming work

- [x] 7. Check the saved frontend client compiles. Owner supplied successful
  `npm.cmd run build` output (1.71 seconds). Deno extension is optional and skipped
  because the extension panel is unavailable. Function checking remains part of
  step 8; this build does not establish Supabase connectivity.
- [x] 8. Implement and test the secure Firebase access bridge. Five Deno security
  tests and four frontend access-helper tests passed. Live verified/unverified
  token checks, claim preservation/refresh and retry passed; test accounts removed.
  Credential stored directly in Supabase; project restriction restored and temporary
  policy-management IAM removed. Function deployed. This proves the bridge, not
  registration migration or actual browser OAuth acceptance. Original requirements:
  first explain its
  design and trusted credential/provisioning method; then prepare checked code
  for owner-led deployment. Validate Firebase project/signature/expiry and verified
  email; assign only `role: authenticated`, preserving other claims. Support
  existing/new users without a permanent Firebase Functions dependency. Refresh
  the token and prove Supabase recognises the identity; test denied invalid tokens.
  Never request credentials in chat, grant approval/Admin roles, or deploy example
  code. Database RLS tests follow with the first table in step 9.
  Completed substep: owner screenshot confirms the dedicated service account
  `supabase-firebase-access@rescuflow.iam.gserviceaccount.com` exists and is enabled.
  Owner reported adding the two requested permissions and screenshot confirms
  `projects/rescuflow/roles/supabaseFirebaseAccess` exists and is enabled; its
  permission contents have not been independently inspected. Current substep:
  owner screenshot now confirms that custom role is granted to the dedicated
  account through project IAM. Current substep: create a JSON credential for that
  account and store it only as the Supabase Edge Functions secret
  `FIREBASE_SERVICE_ACCOUNT`. Completed by the agent after owner authorisation:
  temporarily excepted only RescuFlow, stored the key without printing its value,
  restored inherited enforcement and removed temporary IAM. Failed-transfer keys
  were revoked. Organisation-wide enforcement was never disabled.
  The intended `firebaseauth.users.get` and
  `firebaseauth.users.update` permissions can read/update Firebase users
  beyond claims; the bridge must constrain requests to the verified caller and
  the fixed technical claim. Plan server-secret handling before issuing credentials;
  no service-account private keys belong in chat/frontend.
- [ ] 9. Design and migrate Citizen registration first. Inspect actual old records,
  agree schema/preservation and rollback; create SQL/RLS/trusted save command;
  connect the existing UI. Test verified identity, own save/reload, account changes,
  cross-user denial and actual browser use. Firebase UIDs are text, not Auth UUIDs.
- [ ] 10. Migrate Volunteer applications and files. Agree private schema/buckets
  and policies; retain 5 MiB PDF/JPEG/PNG limits, signature checks, immutable
  submitted documents, retry/cleanup and pending restrictions. Test both legitimate
  uploads and forbidden access, privileged writes and duplicate submissions.
- [ ] 11. Complete migration acceptance. Verify existing data preservation,
  sign-in/out, email verification, reload, real browser/phone uploads and no client
  Firebase database/storage/functions dependencies in migrated registration.
  Review quotas, failure states and rollback; remove controlled test data.
- [ ] 12. Retire replaced Firebase resources and review billing only after explicit
  cutover authorisation. Keep Firebase Authentication. Check shared/remaining
  Google resources and billing dependencies first; do not disable other projects.

## Scope and reporting

No Supabase function/table/bucket deployment or backend migration is complete yet.
Step 8 is a security-sensitive implementation increment, not a dashboard toggle.
Admin provisioning/approval, Volunteer IDs, SOS/mission implementation, AI service
hosting and external Maps/weather costs remain separate increments. This checklist
does not promise that the entire application will be free or continuously available.
Update ticks only after evidence, and report partial completion under the same item.
