# Profile, Nearby and hosted case-map follow-up — 22 November 2026

Owner approved the UI design and only the hosted map migration. Two automatic
approval-review rejections incorrectly retained the older no-deploy rule. After
the owner explicitly reconfirmed the hosted map exception, the exact command ran.
No alternate tool bypass was used. No chat migration, frontend deployment or push.

| Increment | Commit | Verification | Where to check |
| --- | --- | --- | --- |
| Designed saved confirmation | 86d7c39 | Confirmed-save screen, failed save, UID change, Edit recovery, preview and auth/SOS tests | Citizen Profile → Save and continue → Profile saved → Continue |
| Contact label cleanup | b66c9db | Removed label/helper in Profile and SOS; phone validation and ownership unchanged | Profile and SOS → Contact → Edit |
| Compact Nearby | 7ae01fe | Three current updates, official warnings first; older readings collapsed; date/source retained; town reset | Citizen/Volunteer Home → Nearby updates → Previous readings / View all |
| Map availability and viewport | 57325ad | Hosted map migration applied; 3 ongoing pins visible; accepted pin opens read-only summary; identical polling does not reset camera | Volunteer → Map → Cases |

## Checks performed

- Profile/auth/SOS: **38 tests in 4 files passed**. Real Account save integration
  waits for the service acknowledgement; failures never show the saved state.
- Nearby/Home integration: **28 tests in 4 files passed**. Additional agent runs
  covered current-warning priority and history alongside fresh warnings.
- Map/source/lifecycle: **24 tests in 4 files passed**, including camera fitting,
  radar/forecast separation, exact/coarse positions and ignored-abort recovery.
- User-web production build and lint exited 0. Existing >500 kB bundle advisory
  and three pre-existing lint warnings remain. No full-suite rerun this increment;
  the prior 81-file/418-test run remains separately dated evidence.
- Map SQL privacy/eligibility suite passed in local PostgreSQL with fixture rollback.
- Browser visual check used the actual Profile preview with labelled TEST ONLY
  values, not an invented real profile. Continue carried contact into the SOS
  preview; the unverified label was absent. No real Profile or SOS was saved.
- Live Home showed 133 older readings collapsed. Opening Previous readings showed
  three rows with original 20 November timestamps and View all. No new scrape.
- Live hosted Volunteer Map showed **3 of 3 ongoing cases** and three coloured
  pins, all inside its viewport. Clicking an Assigned pin opened its summary
  within the app frame; another Volunteer’s case had no accept/open-mission action.
- Marker computed styles: 40 px white-icon circular pins; blue Assigned and purple
  Assisting. Camera now fits loaded positions instead of hiding accepted cases
  outside the initial Klang view. Unchanged polling results do not reframe it.
- Browser viewport observed was 718 px with a 640 px frame, no horizontal overflow;
  this is not a physical-phone or exact 375 px test.

## Hosted changes — map only

Applied `supabase/migrations/202611220002_volunteer_case_map.sql` directly using
`supabase db query --remote --file ... --yes`, after verifying the linked project
matched the app. Recorded **only 202611220002** in hosted migration history.

Read-only verification confirmed:

- `volunteer_case_map(integer,integer)` exists.
- Authenticated role has EXECUTE, anonymous role does not; UID-linked current
  approved eligibility remains enforced inside the function.
- `sos_conversation(uuid)` is absent and **202611220001 is not recorded**.
- No hosted rescue, assignment, profile or chat test records were inserted/changed.

The browser’s approved Volunteer account owns none of the three ongoing cases;
its own-assignment ring/exact-location path therefore remains verified by local
SQL/controlled tests rather than claimed as a live own-assignment check. Use the
same Volunteer account that accepted a mission to see its “Your mission” ring.
No assignment was changed just to manufacture that evidence.

Chat remains for the next authorised increment. The old local raw-SQL migration
history reconciliation note remains applicable to the local database; the hosted
map history is now recorded correctly.

Evidence: [map deployment checks](evidence/2026-11-22-profile-map-followup/map-deployment-verification.json),
[profile tests](evidence/2026-11-22-profile-map-followup/profile-final/results.json),
[Nearby tests](evidence/2026-11-22-profile-map-followup/nearby-lead/results.json),
[map tests](evidence/2026-11-22-profile-map-followup/map-green/results.json).

![Profile saved UI — isolated preview](evidence/2026-11-22-profile-map-followup/profile-saved-preview.jpg)

![Hosted ongoing case pins](evidence/2026-11-22-profile-map-followup/hosted-case-pins.jpg)
