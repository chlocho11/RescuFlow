# Citizen and Volunteer registration persistence

Owner approved the UID-keyed private collections and 5 MB PDF/JPEG/PNG limit in the
registration setup conversation. Implement in the current checkout; preserve the
untracked sign-in-flow DOCX and historical mobile code. No commit or live deployment
is authorised by this plan. Prepare a concrete deployment for owner approval.

## Architecture

Firebase Authentication remains identity. Clients read their own records using
Firestore rules; callable Node Functions perform verified-user writes. Private
Storage objects are immutable, scoped to UID and random submission attempt. A
server finalisation command verifies size, MIME and file signatures before a
transaction creates one pending application. No public download URLs are stored.
No approval command or administrator provisioning is introduced. Source deployment
proposal: Node 22, asia-southeast1, minInstances 0, maxInstances 1 per function;
confirm project resource locations before deployment.

## Tasks

- [x] Write failing validation and registration tests; implement trusted commands.
- [x] Add deny-by-default Firestore and Storage rules and emulator tests.
- [x] Replace the rejecting onboarding adapter with callable saves/private uploads.
- [x] Retrieve own saved records after auth restoration and registration; keep IC
      in memory only. Show durable application status without synthetic approval.
- [x] Keep actual SOS/mission workflows unavailable; never route live users to mock
      records. Preserve existing development previews as isolated reference work.
- [x] Run unit, frontend build/lint and emulator integration/security checks.
- [x] Review changes and prepare live deployment commands for explicit approval.

## Verification results

27 October 2026: four Functions validation tests passed. Auth/Firestore/Storage/
Functions emulator integration exited successfully, covering private records,
verified identity, upload constraints/signatures, immutable uploads, duplicate
finalisation and pending status. `resource == null` was required explicitly to
reject overwrites in the Storage emulator; the regression assertion now passes.
Frontend build and lint passed. Focused auth/adapter tests passed (25 tests in
three files). The broader run passed 91 tests in 29 files but exited unsuccessfully
on a worker startup timeout; its affected AccessFlow file passed in the focused
run. No complete broad-suite success or live browser success is claimed.
Functions production dependency audit reported zero vulnerabilities. Emulator
execution used host Node 24 while deployment targets Node 22.

The owner subsequently authorised deployment. All three Functions and rules are
live in `rescuflow` on Node 22. Live SDK smoke checks passed for Citizen save/reload,
Volunteer uploads/finalisation/pending status, private access, immutability and
idempotent retries. Disposable accounts/data were removed. Three callable CORS
preflights passed. Build/runtime permissions and Cloud Run invocation policy were
fixed, with details in functions/README.md. Browser OAuth/email and real-phone
acceptance remain pending; browser automation was unavailable.

## Failure and lifecycle policies

Failed uploads/finalisation never display success. A pending application cannot be
replaced or resubmitted. Rejected reapplication and approval/email policies remain
unresolved. Files from failed attempts can be deleted by their owner, but files
referenced by a submitted application cannot. Cleanup is best-effort; document
orphan retention as a remaining decision, without silently adding a scheduler.
File-header checks reject obvious MIME spoofing, not malware or falsified identity.
