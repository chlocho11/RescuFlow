# Combined feature integration — 18 December 2026

Merged flood-risk-and-rescue-routing (d961b39) and guest-weather-notifications
(5a4d1a8, including mobile-navigation-spacing) into the main-based isolated branch.
Only checklist append conflicts required resolution; both histories were retained.
Both source branch tips are ancestors of the integrated result.

Verification:
- Both web production builds passed with dummy local Supabase configuration.
- Expanded web run: 131 passed, one intermittent nearby-notice failure; the affected
  test passed in isolation, and its complete file plus shared notification tests
  subsequently passed (15 tests). The initial failure is retained here rather than
  described as an entirely clean first run.
- Admin saved-evidence comparison: 12 passed. Python offline AI fixtures: 301 passed.
- Disposable PGlite actual SQL Admin publish -> canonical risk -> Home parser and
  outbox -> production sender checks passed; no hosted database used.
- Sender/worker/coverage offline suite: 32 passed.
- Local phone-width browser (375px, reduced motion): risk card above Quick access,
  82px navigation with 16px bottom padding, no horizontal overflow. Controlled High
  risk preview also fit; normal Guest Home correctly showed unavailable with dummy
  backend configuration. Physical-phone, real pushes and signed-in acceptance were
  not repeated and are not established by this merge.
- Offline CI expanded to cover merged risk, station notices and sender/worker logic.

No deployment, paid AI call, hosted data modification or original working-file
edit was performed. Original dirty checkout stays on its old local main commit;
remote main can advance safely without checking out or resetting its files.
GitHub main Actions result will be reported separately after push.
