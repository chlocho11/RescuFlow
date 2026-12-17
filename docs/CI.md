# Basic CI

GitHub Actions runs `.github/workflows/ci.yml` on pushes, pull requests and manual
**Actions → Offline checks → Run workflow** requests.

It installs locked web dependencies, builds Citizen/Volunteer and Admin, runs the
selected web unit/component tests, Admin evidence-comparison tests, and all Python
AI fixture tests. The selected web baseline covers routing, GPS sharing, SOS
form validation, town readings, warning summaries and the push worker.
The build/test step runs inside an isolated Linux network namespace: outbound
connections are unavailable. Only dummy Supabase configuration is supplied.
Dependency installation needs internet, but no application/provider credentials.

There is no deployment, migration, hosted-data access or live AI evaluation.
No GitHub secrets are required. Existing live/emulator/database acceptance tests
are deliberately outside this basic check; real-device checks remain separate.
The complete UI regression suite is not part of this initial baseline: the local
working tree has existing mission-preparation and Admin assessment UI failures.
These were observed during setup and are not hidden with continue-on-error or
changed as part of CI. Broader UI-suite adoption needs a separate reconciliation.

The workflow becomes active after this commit is pushed to GitHub. Inspect its
first Actions run for the actual GitHub/Linux result; local checks alone do not
establish a successful hosted CI run. Branch protection is not changed.

## Local verification — 17 December 2026

Both production builds passed. The selected web tests passed (74), Admin evidence
comparison passed (12), and Python tests passed (301). Shell syntax checked with
Git Bash. The Linux network-namespace wrapper requires its first GitHub runner
execution; it cannot be verified on this Windows host. No deployment was run.
