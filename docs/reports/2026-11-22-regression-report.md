# Full regression follow-up — 22 November 2026

Requested after the overnight report: finish regression, diagnose the stall, fix
failures, and commit locally without push or deployment. This follow-up supersedes
the overnight report's incomplete-regression status. **Full frontend regression passed.**

## Why the overnight runs stopped making progress

Windows System events record Modern Standby entry at **02:17:48 MYT** for idle
timeout, then standby periods through the overnight run. After an entry at
**05:12:22**, the next recorded exit was **09:47:44**, triggered by keyboard input.
These intervals align with the partial logs and long tool/clock gaps. This is
evidence of computer suspension, not a demonstrated assertion failure or a
Vitest pool deadlock. The original partial logs remain preserved as history.

[Relevant event timestamps/reasons](evidence/2026-11-22-regression/standby-events.json)
contain no account, device identifier, push endpoint or application records.

## Fix and repeatable command

Added [the Windows regression wrapper](../../scripts/test-user-web.ps1):

```powershell
# From the repository root, PowerShell 7 on Windows
pwsh -NoProfile -File scripts/test-user-web.ps1
```

It uses the installed Vitest runner and the existing isolated, single-worker
thread configuration. It holds temporary system/execution power requests only
for the command, then disposes their handle in `finally`. It does not request the
display stay on, change permanent power settings or bypass screen locking.

Keep the laptop plugged in and lid open. Windows can override requests for
user-initiated sleep/lid closure; on Modern Standby battery operation their
duration is limited. See Microsoft's
[PowerSetRequest documentation](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-powersetrequest).

Output goes to `docs/reports/evidence/latest-regression/`: `results.json`,
`console.txt` and `run.json`. The wrapper replaces only those three known report
files so a failed attempt cannot inherit an old passing report. To retain runs,
pass a distinct repository-relative `-OutputDirectory`.

## Results

- Default-runner reproduction: **68 files / 316 assertions passed**, but exit
  **1** with one unhandled worker-start timeout for `LiveOpsUpdates.test.tsx`.
  Windows again entered standby at **13:22:51** and resumed at **13:37:13** during
  this unguarded run. The missing file was not counted as tested or passing.
  [Final diagnostic output](evidence/2026-11-22-regression/baseline-summary.txt).
  [Reproduction sleep/resume events](evidence/2026-11-22-regression/reproduction-standby-events.json).
- Complete guarded run: **69 files / 317 tests passed**, **0 failed**, **0 skipped**,
  **0 todo**, **no unhandled runner errors**, exit **0**. It ran from **13:38:49 to
  13:48:47 MYT** (Vitest duration 595.69 seconds). No tests were removed, skipped,
  weakened or retried individually to produce this result. Existing pool and
  isolation settings were preserved.
  [Machine-readable results](evidence/2026-11-22-regression/full/results.json),
  [complete console log](evidence/2026-11-22-regression/full/console.txt), and
  [exit/cleanup metadata](evidence/2026-11-22-regression/full/run.json).
  A successful Windows event query found **zero standby entries during this run**:
  [guarded interval check](evidence/2026-11-22-regression/guarded-standby-check.json).
- Wrapper failure-path check deliberately selected no matching test file:
  exit **1**, power handle disposed, previous synthetic passing marker absent.
  This expected failure is a runner check, not an application regression.
- Both native power-request calls succeeded. Reading `powercfg /requests` needs
  administrator privileges in this session, so its listing was not verified;
  no admin elevation or permanent policy change was made.
- Collector fixtures: **21/21 passed**, no live JPS/JKM fetch or file replacement.
- Fresh user/admin production builds and lint: **exit 0**. Existing large-bundle
  advisories remain (user 793.90 kB; Admin 659.47 kB). User lint retains its three
  existing radar/FloodHub effect and advisory-export warnings; Admin lint is clean.
- Reviewer checked power lifetime, exception/failure cleanup, exit propagation
  and artifact replacement; no remaining actionable finding.

No application assertion failure was found, so no application code was changed.
The fix addresses local test execution and preserves honest reports on failure.

## What this does and does not verify

The shared frontend suite includes Citizen, Volunteer and Admin components,
provider/command fixtures, routing, isolation and lifecycle tests. It does not
replace hosted database/RLS/transaction, Edge runtime, real-phone or live sender
acceptance. No app behavior, provider, schema, schedule, identity or rescue record
was changed by this follow-up.

Still required separately:

1. Local SQL/RLS/transaction suites when Docker is running; Edge tests when Deno
   is available. Both remain unavailable in this follow-up.
2. Simultaneous two-Volunteer claim and current hosted pending/revoked/privacy/
   private-photo acceptance, using separately approved labelled test records.
3. Real-phone sign-in, permissions, GPS, uploads, frame/resume and navigation.
4. Observed closed-tab SOS/weather push and real-phone delivery.
5. Authorised deployment/scheduler coverage and qualifying live rain advisory;
   spatial quota/licence checks; later AI/email work under its own scope.

The existing unrelated Firebase newline edit, `.vscode/`, untracked ReviewerPage
and sign-in Word file remain untouched. No push or deployment.
