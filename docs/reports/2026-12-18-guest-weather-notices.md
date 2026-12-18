# Guest MET warning notices — 18 December 2026

## Change
The shared in-app official-weather notice now loads warnings for the selected town
without requiring a signed-in UID. Guest dismissals use a browser-local guest/town
key, separate from signed-in account history. Citizen and Volunteer notice routes,
timeout behaviour, selected-town matching and stale/unavailable suppression remain.
No browser push, device registration, backend, database or AI changes were made.

## Verification
- Five focused test files passed: 35 tests covering guest Map notice, correct town,
  dismissal/re-entry, account/town isolation, Alerts acknowledgement, stale and failed
  feeds, existing signed-in behaviour and browser-push authentication protection.
- User production build passed.
- Added the new notice regression tests to the offline CI baseline.
- Phone-width local Guest page had no horizontal overflow. The controlled visual
  popup check could not be completed because the browser automation became
  unresponsive; do not claim a live official warning or physical-phone receipt.
- No warning fixtures were written to hosted monitoring data. No paid AI calls.

## Try it
Open RescuFlow without signing in, choose a town, and keep the app open. A new,
currently valid official warning applicable to that town can show the same in-app
notice used by signed-in users. Dismiss it or open View warning to acknowledge it.
Browser push still requires sign-in and notification permission.
