# Registration commands

**Legacy rollback deployment:** registration in user-web now targets Supabase.
This directory and the deployed Firebase resources are retained unchanged for
rollback/data preservation. See `../supabase/README.md` for the active backend.
Do not redeploy or switch back blindly after new Supabase records are written.

Migration direction confirmed 4 November 2026: these Firebase application commands
will be replaced by Supabase Edge Functions/database transactions; Firebase Auth
stays. This directory currently remains the deployed registration implementation.
Do not delete it, remove cloud resources or downgrade billing before verified
replacement and explicit cutover approval. See
`../docs/Supabase_Migration_2026-11-04.md`.

This increment implements registration only. No Admin provisioning, approval,
Volunteer ID issuance, decision email, SOS submission or mission commands exist.
Deployment was authorised and completed on 27 October 2026 in `rescuflow`.

## Private records

- `citizenProfiles/{uid}`: schemaVersion 1, UID, fullName, unverified contact
  phone (`phoneVerified: false`), IC number, authenticated email and timestamps.
- `volunteerApplications/{uid}`: schemaVersion 1, UID, fullName, unverified phone,
  IC number, contactEmail, optional organisation, attemptId, documentPaths,
  `status: pending` and timestamps. Only Functions writes these collections.
- `registrationLocks/{uid}`: server-only finalisation/cleanup lease. Its two-minute
  expiry exceeds the command's 30-second execution deadline. This is not an
  application status or a retention policy. Clients cannot read or write leases.

Client uploads are immutable at `volunteerDocuments/{uid}/{attemptId}/{kind}`.
Both files are validated before the exact object generations are copied into
`submittedVolunteerDocuments/{uid}/{attemptId}/{kind}`. Clients cannot write or
delete submitted copies. Public download tokens are removed before commit; no
download URLs are persisted. Server metadata/header validation checks PDF/JPEG/PNG
and 1 byte–5 MiB. It is not malware scanning or identity verification.

Finalisation is serialised per UID and the application is created transactionally.
Concurrent requests may receive `aborted` and should reload status; retrying a
completed attempt is idempotent. Additional applications/resubmission remain
disabled. The caller's expected UID is compared to verified Firebase identity to
prevent a browser account-switch race. Every command requires email verification.

Failed/losing attempts are cleaned under the same lease. A hard process termination
can leave an expiring lease and unreferenced files: the next attempt recovers them,
or the authenticated owner can call `discardVolunteerUploadAttempt` with
`{expectedUid, attemptId}` after expiry. This command never deletes referenced
application documents. Automated retention/deletion policy is still to be agreed;
no background scheduler has been silently introduced.

## Verification

```powershell
npm --prefix functions ci
npm --prefix functions test
$env:FUNCTIONS_DISCOVERY_TIMEOUT = '120'
$env:FIREBASE_FUNCTIONS_DISCOVERY_OUTPUT_PATH = 'true'
firebase emulators:exec --project demo-rescuflow --only 'auth,firestore,storage,functions' 'npm.cmd --prefix functions run test:emulator'
```

Java 21+ is needed for emulators. Runtime deployment targets Node 22; a host Node
24 emulator run is not proof of exact Node 22 runtime parity. Integration tests
refuse to run without localhost Auth/Firestore/Storage emulator environment vars.
They exercise real callable SDK requests, token verification, file uploads, rules,
file signatures, cross-user access and duplicate finalisation with fictional data.

## Deployment

Project: `rescuflow`. Firestore location was verified read-only as
`asia-southeast1`. Proposed Functions region matches it; minInstances 0,
maxInstances 1/function, 256 MiB, 30-second timeout. The three command names are
`submitCitizenProfile`, `submitVolunteerApplication`, `discardVolunteerUploadAttempt`.

Owner-authorised deployment command:

```powershell
$env:FUNCTIONS_DISCOVERY_TIMEOUT = '120'
$env:FIREBASE_FUNCTIONS_DISCOVERY_OUTPUT_PATH = 'true'
firebase deploy --project rescuflow --only 'functions:registration,firestore:rules,storage'
```

Storage rules use Firestore cross-service checks; deployment may request the
corresponding service permission. Review it for this project. No Hosting, Maps,
Flood API or AI service configuration is part of deployment. Runtime/build/artifact
usage may incur charges under Blaze; instance limits are not billing caps.

The first real build required explicit permissions on the default Compute service
account `228422192839-compute@developer.gserviceaccount.com`: source-bucket Object
Viewer, `gcf-artifacts` repository Writer, project Logs Writer and Datastore User,
and upload-bucket Object Admin. No project Editor role was granted. This account
currently serves both build and runtime; a dedicated runtime identity can be a
later infrastructure increment. The Functions artifact repository has a one-day
image cleanup policy. CLI HTTP discovery timed out locally; supported file-based
discovery above loaded the same source successfully.

Cloud Run invocation IAM must allow `allUsers` with `roles/run.invoker` on these
three callable services; Firebase verified-user authentication remains enforced
inside each callable. Failed first creation did not leave that policy in place,
so it was explicitly repaired. Firebase Storage's service agent additionally has
`roles/firebaserules.firestoreServiceAgent` for the rules' Firestore lookups.

`node test/live-registration.mjs --project=rescuflow` is an explicitly live smoke
check, separate from automatic tests. It uses the signed-in Firebase CLI account
in memory to provision disposable `smoke-*` accounts, calls the same client SDK
services as the frontend, and removes only its own accounts, private records and
files in `finally`. No existing users are changed, no real ICs or documents are
used, and no credentials are printed or persisted by the script. This checks the
deployed backend, not browser popup/email delivery or mobile behaviour.

After deployment, use a fictional Citizen profile and Volunteer PDF/image through
the actual frontend. Confirm reload/login retrieval, restricted pending access and
denial of cross-user reads. Real Google sign-in and email delivery require owner
participation. Do not use real ICs for initial acceptance testing.

## Live verification — 27 October 2026

Deployment completed successfully on Node 22. The live smoke check exited 0:
Citizen profile save/reload, private reads and direct-write denial; Volunteer
uploads, finalisation, saved pending status, immutable private document access,
same-attempt retry and safe discard of a submitted attempt. Disposable accounts,
records and files were removed. Expected denied-access assertions can emit
Firestore permission-denied messages during this test; these are successful
negative security checks. All three callable CORS preflights returned 204 with
`http://localhost:5173` allowed. No browser OAuth/email or real-phone acceptance
is claimed: the browser automation runtime was unavailable this session.
