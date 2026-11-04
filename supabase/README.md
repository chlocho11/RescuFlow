# Active Supabase registration backend

Owner authorised setup, deployment and related commits on 4 November 2026.
Firebase Google/email-password Authentication remains the login system. No
Supabase Auth account is created; Firebase UID stays a text identity key.

## What is deployed

- `firebase-access`: verifies Firebase RS256 signature, project, audience, expiry,
  verified email and current disabled/revoked state; adds only the caller's
  `role: authenticated` claim while preserving other claims. That technical role
  grants no Admin status or Volunteer approval. Client tokens refresh afterward.
- `registration`: verified-caller commands for Citizen save, Volunteer finalisation
  and failed-attempt discard. An `expectedUid` check prevents account-switch races.
- `citizen_profiles`: private profile JSONB plus UID and timestamps.
- `volunteer_applications`: private profile JSONB, status, canonical UUID attempt,
  private object paths and timestamps. One current application per UID. New
  applications always start pending; no approval/ID/email command exists.
- `registration_locks`: server-only five-minute finalisation/cleanup lease. Database
  RPCs acquire and finalise atomically and are executable only by service_role.
- `registration-staging` and `registration-submitted`: private 5 MiB PDF/JPEG/PNG
  buckets. RLS grants owner upload/read/delete only in staging; submitted objects
  are owner-readable only when referenced by their application and never client
  writable/deletable. Headers and MIME/size are checked at the trusted boundary.

JSONB preserves the approved existing registration fields without inventing a
complete future rescue schema. Relational UID, attempt, status and timestamps
support ownership, uniqueness and transactions. RLS denies other users, unverified
emails and wrong-project JWTs. Clients cannot write profiles/applications directly.
Precise SOS/mission records, Admin auth and Realtime subscriptions are not added.

## Credentials and deployment

`FIREBASE_SERVICE_ACCOUNT` is stored only in hosted Edge Function secrets. Its
dedicated Google identity has only `firebaseauth.users.get` and
`firebaseauth.users.update`. Those permissions are broader than claims, so the
handler constrains all requests to the verified caller and fixed claim. Never
accept a client UID/role or expose privileged keys in VITE settings/source/logs.
The Supabase server key comes from the hosted `SUPABASE_SECRET_KEYS` dictionary.

Both endpoints disable Supabase-native JWT verification because they manually
verify Firebase JWTs. Disabling that setting alone would not be secure. CORS allows
the local localhost/127.0.0.1 port 5173 app; add actual deployment origins through
`ALLOWED_ORIGINS` before hosting. Origin filtering is supplementary, not identity.

Key creation required a temporary exception only in project RescuFlow. The
provisioning script restored inherited enforcement and removed its temporary
policy-management grant. Failed-transfer keys were revoked. Do not rerun credential
provisioning casually; deliberate rotation must also revoke the previous key.
The script uses a temporary file outside the repo for the CLI transfer, deletes
it in finally and never prints values. Cleanup stages independently attempt all
restorations. These Windows tooling scripts use signed-in local CLIs, not browser
credentials committed to the repo.

```powershell
npx.cmd supabase functions deploy firebase-access registration --remote=hakzfybequdjnkczexhy --use-api --yes
```

Direct Postgres migration push timed out on this network. The authenticated SQL API
fallback applied `202611040001_registration.sql` and recorded its version in
`supabase_migrations.schema_migrations` in the same transaction. Do not rerun an
already-applied migration manually. New migrations need their own reviewed version.

## Existing data and rollback

The migration copied one Citizen profile, one Volunteer application and two files
(63,480 bytes). Profile values, statuses and timestamps are preserved; each file
was checked with SHA-256 after upload. Object paths now reference private Supabase
storage. Original Firestore records and Firebase Storage objects were not deleted.
The copy script refuses a differing target record and can verify an unchanged
copy; after new Supabase updates it must not overwrite from the old snapshot.

`user-web/src/pages/auth/onboardingFirebase.ts` is an unused rollback reference.
Rollback requires reconciliation of any new Supabase writes, not simply swapping
an import. Old Firebase resources/billing remain unchanged until separately
authorised retirement. Other Google projects, Maps/Flood and AI costs are separate.

Normal failed attempts are cleaned under the UID lease. Hard termination can leave
private files until the next UID operation/explicit authenticated discard recovers
them after lease expiry. There is no automatic retention scheduler or malware/
identity-verification guarantee. Submitted files are immutable and never public.

## Verification

```powershell
npx.cmd --yes deno test --config supabase/functions/registration/deno.json supabase/functions/firebase-access/handler_test.ts supabase/functions/registration/validation_test.ts
npx.cmd --yes deno check --config supabase/functions/registration/deno.json supabase/functions/registration/index.ts
npx.cmd supabase db query --remote=hakzfybequdjnkczexhy --file supabase/tests/registration_security.sql --yes
node supabase/scripts/smoke-firebase-access.cjs --confirm-rescuflow
node supabase/scripts/smoke-registration.cjs --confirm-rescuflow
```

Live smoke scripts create and remove only disposable test accounts/records/files.
The SQL test runs in a rolled-back transaction. Checks passed for fixed identity,
invalid/unverified/revoked-user rejection, claim preservation, Citizen save/reload,
RLS denial, file constraints/signatures, immutable submitted files, pending status,
concurrent retries, uppercase UUID canonicalisation and failed-attempt cleanup.
Browser automation could not reach the local page despite a successful local HTTP
check; actual Google/email/browser/phone acceptance is still required. The frontend
access suite's lazy preview wait was increased to cover cold Windows compilation.

Final verification: 29 focused frontend tests (four files), seven Deno backend
tests, frontend build/lint, SQL RLS tests and both live smoke scripts passed.
The production bundle contained no Firestore/Storage/Functions endpoint strings.
`npm audit fix` without force plus a targeted
`@grpc/grpc-js` 1.13.6 override fixed the inherited dependency advisories; the final
frontend install/audit reported zero vulnerabilities without downgrading Firebase.

No claim is made that Admin approval, rescue operations, Realtime UI, AI hosting,
or no-billing retirement has been completed by this registration migration.
