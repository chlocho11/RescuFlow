# Firebase Authentication + Supabase migration

Owner confirmed: 4 November 2026. Documentation and hands-on setup guidance only;
no migration implementation, deployment, deletion or billing change authorised.
This records an owner-approved architecture amendment, not supervisor approval.

Subsequent authorisation: the owner asked the agent to complete setup and commit
related changes. The Firebase access bridge and registration endpoint are now
deployed, private schema/buckets created, and the existing records/files migrated
and verified. See `../supabase/README.md` for evidence and remaining acceptance.
The original planning-only limitations below are historical; billing changes and
deletion of original Firebase data/resources remain unauthorised.

## Decision and current state

Keep existing Firebase Google/email-password authentication, verification/reset
flows and Firebase UIDs. Replace the application backend with Supabase:

| Responsibility | Target |
| --- | --- |
| Identity and sessions | Existing Firebase Authentication |
| Application records | Supabase PostgreSQL replacing Firestore |
| Private documents and images | Supabase Storage replacing Firebase Storage |
| Trusted commands/orchestration | Edge Functions and database transactions |
| Authorised live updates | Supabase Realtime |
| AI analysis | Dedicated Python/FastAPI/Pydantic service, hosting unresolved |

React user/admin apps and the preserved Flutter prototype remain as before.
Future mission acceptance must remain atomic; server commands enforce Admin and
approved-Volunteer access. Role selection is navigation intent only. FastAPI
remains AI-only. Human review and one deterministic priority authority remain.

Existing Firebase registration code/resources remain current. Prior live checks
used disposable accounts, but that does not prove no real records exist today.
Inspect and preserve actual data before designing migration/cutover. No dual-write
or identity/account recreation strategy is approved. Detailed SQL schemas, RLS
policies and command contracts are not finalised by this document.

## Identity and security details to resolve before coding

- Configure the official Firebase third-party auth integration for `rescuflow`.
- Preserve Firebase UID as text; Firebase users need not appear in Supabase's
  `auth.users` table. RLS must use verified JWT identity without UUID assumptions.
- Official integration requires a Firebase custom claim `role: authenticated`.
  Design trusted claim provisioning for existing and future accounts, preserving
  other claims. Never set privileged claims from browser input. This API role is
  not Citizen/Volunteer/Admin approval. Provisioning must not silently retain a
  Firebase Functions dependency that defeats the intended billing reduction.
- Trusted commands must verify Firebase issuer/audience/project, signature,
  expiry and verified email. Confirm the Edge Functions JWT configuration for
  external Firebase tokens; do not assume Supabase-native JWT verification works.
- Retain approved 5 MiB PDF/JPEG/PNG limits, server signature checks, private
  immutable submitted documents and best-effort failed-upload cleanup.
- Use restrictive RLS for tables/Storage/Realtime. Only trusted commands may
  change approvals, IDs or mission assignments. Keep secrets server-side and ICs
  out of browser disk persistence/logs. Persist object paths, not public URLs.

## Owner-led console setup

1. Sign in at https://supabase.com/dashboard and create/select a Free organisation.
2. Create a project named `rescuflow`; generate a strong database password and save
   it in a password manager. Do not paste it into chat or commit it.
3. Choose Singapore when available, appropriate for Malaysia. Keep Free defaults
   and wait for provisioning; no paid upgrades/add-ons are needed for this step.
4. In Authentication settings, locate Third-party Auth, add Firebase and use
   Firebase project ID `rescuflow`. UI labels may vary; follow the official guide.
5. Stop before creating tables, buckets or deploying functions. Review the first
   registration schema, RLS and trusted claim-provisioning design together.
6. Later collect the project URL and publishable key for client configuration.
   Never share database passwords, secret/service-role keys or service-account
   private keys. A publishable key alone does not secure data; RLS is essential.

## Incremental migration and acceptance gates

1. Inventory existing users/records/files and design preservation/rollback.
2. Validate Firebase token integration and trusted claim provisioning with test
   users. Unverified, wrong-project and unauthenticated access must be denied.
3. Design and migrate Citizen registration first. Verify save/reload, existing UID
   continuity, ownership and account-switch handling through the actual browser.
4. Migrate Volunteer documents/finalisation. Verify private access, file limits,
   header checks, safe retries, duplicate races, failed-upload cleanup and pending
   restrictions. Document retention decisions rather than adding silent schedulers.
5. Check signed-in/out and denied-access states, mobile uploads, SQL/RLS/command
   tests and live smoke tests; remove only controlled disposable test data.
6. Obtain explicit cutover approval, migrate verified data and retire superseded
   Firebase Functions/Storage/Firestore use. Review remaining Google resources
   before a separately authorised downgrade/billing action. Never disable a shared
   billing account needed by other projects or the Flood/Maps work.

Approval, SOS, missions, AI orchestration and admin provisioning are separate
increments; migration must not claim those unimplemented features now work.

## Cost and availability limits

As checked 4 November 2026, Supabase Free lists 500 MB database, 1 GB file storage,
5 GB egress and 500,000 Edge Function invocations. Free projects can pause after
one week of inactivity. Stay within quotas; zero recurring backend spend is the
target, not an unlimited availability guarantee. Maps, AI models, Python hosting,
notifications/scheduling and third-party sources need separate quota/cost review.
Do not confuse moving files with removing all Google billing dependencies.

## Official references

- https://supabase.com/docs/guides/auth/third-party/firebase-auth
- https://supabase.com/pricing
- https://supabase.com/docs/guides/platform/billing-on-supabase

Initial planning increment verified documentation only. Subsequent owner-authorised
setup deployed the bridge/registration schema and commands, migrated and verified
the existing records/files, and passed SQL/live SDK and focused automated checks.
See `../supabase/README.md` and `Supabase_Setup_Checklist.md` for current evidence.
