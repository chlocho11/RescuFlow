# RescuFlow test catalogue

## Volunteer preparation — 24 November 2026

Local Task 5 implementation: **46 focused tests + 15 existing chat tests passed**,
shared app build/lint passed, and the new local SQL suite rolled back its fixtures.
See the [viewing guide, actual checks and remaining acceptance](reports/2026-11-24-volunteer-preparation.md).

| Boundary | Checks |
| --- | --- |
| Reviewed projection / identity | `features/mission-resources/resourceData.test.ts`: verified UID before/after read, missing/denied/malformed data, bounded categories/times, timeout/cancellation, no private Admin projection |
| Preparation UI | `features/mission-resources/MissionResources.test.tsx`: review/empty/stale/history, polling/reconnect, account/version change, failed-read withdrawal, StrictMode/unmount |
| Existing mission route | `pages/volunteer/MissionPreparation.test.tsx`: hidden before acceptance, same-sheet display after acceptance, completed record, navigation/progress/chat retained |
| Trusted local command | `supabase/tests/sos_ai_preparation.sql`: explicit Admin review, canonical resource contract, assigned/approved access, completed record, input-version review invalidation; ROLLBACK |
| Layout | Labelled synthetic browser fixture; 320 px, 200% text, desktop 640 px frame. Physical-phone acceptance remains pending. |

The dated catalogue below is historical; these new checks do not establish hosted
deployment or live AI output.

Updated 23 November 2026. This is the test index, not a claim that every test
below was executed against the hosted app. See the dated
[morning report](reports/2026-11-22-morning-report.md) for actual results and blockers.

**Latest follow-up:** clean **81 files / 418 tests passed**, exit0, no failures/skips. Both builds/lint, 21 collector fixtures and new local SQL suites passed. The final Volunteer warning-link correction then passed 17 focused tests. [Results and deployment boundaries](reports/2026-11-22-user-flow-fixes-report.md). Earlier 69-file overnight results remain historical.

**Later Profile/Nearby/map follow-up:** 38 Profile/auth/SOS, 28 Nearby/Home and 24 map checks passed in focused runs; build/lint passed. Only the hosted map migration is applied. Three live ongoing pins and an accepted-case summary were verified. [Follow-up evidence and viewing guide](reports/2026-11-22-profile-nearby-map-followup.md).

**23 November overnight partial result:** 13 chat tests, local security SQL and four concurrent transaction scenarios passed. Chat backend now hosted; no two-account browser exchange or full-suite rerun completed. Existing418-test result remains22November evidence. [Actual results and blockers](reports/2026-11-23-0500-report.md).

**23 November live acceptance, 12:26–12:30 MYT:** a new labelled hosted SOS passed Citizen submission → Admin approval → Volunteer acceptance → En route → Assistance in progress → Completed. Citizen Track updated without refresh, both accounts exchanged messages automatically, and completed chat was read-only. Hosted read-only SQL corroborated completed status and exactly two messages/two sender roles. Navigate opened the saved point in Google Maps. No push/deployment. Full reload/screenshot tooling stalled; physical-phone and adversarial live checks remain separate. [Reference, results and viewing guide](reports/2026-11-23-live-chat-sos-report.md).

**23 November chat redesign:** 60 focused tests passed (chat, adapter, protected routes/Back, auth, missions and Track); build/lint passed. Live existing completed history opened for both roles, Back restored the selected case, desktop/375px bounds and a 700-character unsent composer draft fit the frame. No new hosted messages, push or deployment. Screenshot/pixel inspection and physical-phone keyboard remain unverified. [Detailed evidence and viewing guide](reports/2026-11-23-chat-redesign.md).

**23 November redesigned-chat live UX pass:** new TEST ONLY assigned reference 68d0a97c-6539-4582-a609-3763d73bb45f has five genuine messages (three Citizen/two Volunteer), automatic arrival, Back-to-same-case, long multilingual wrapping, scroll preservation and outage/draft recovery. Two P2 UX issues remain: focus after send and faint input boundary. [Evidence, limits and viewing guide](reports/2026-11-23-redesigned-chat-live-ux.md).

**23 November small chat fixes:** send-focus regressions reproduced first; 25 focused chat/access checks passed after the fix. Live Volunteer pointer and Citizen keyboard sends retained composer focus; stronger border computed correctly on both roles at 3.62:1 against white, with 375px frame bounds retained. Build/lint passed with existing unrelated warnings. [Viewing guide and exact limits](reports/2026-11-23-chat-small-fixes.md).

## Eight approved follow-up fixes — 22 November afternoon

See the [implementation/viewing report](reports/2026-11-22-user-flow-fixes-report.md)
for per-feature evidence and deployment boundaries. The older overnight runtime
blockers below are historical: Docker is now running and the two new SQL suites
passed locally. Deno and hosted acceptance remain separate.

| Fix | Reproducible automated checks | Live / remaining checks |
| --- | --- | --- |
| SOS contact | profileContact, SosContactIntegration, ReportContact, SosForm | Missing-profile/Edit/reset verified; live populated Profile prefill pending |
| Home Back/order | homeScroll, navigation, HomeOrigin, VolunteerHome | Citizen SOS/Alarm Back, Volunteer Back/order checked; physical phone pending |
| Refresh/Nearby | manualWeatherRefresh, OfficialWeatherWarnings, NearbyTownReadings | Public explicit refresh and dated JPS checked; no scrape/schedule |
| SOS notices/badges | CitizenRescueEventsProvider, UserShellRescueEvents, BottomNavigation, Track/Alerts | Stored live updates/badges checked; new-event shell tests controlled |
| Approved login | AccessFlow, GoogleAccess, onboardingService | Existing approved browser entry redirects Home; fresh both-method physical login pending |
| Missions | LiveMissions, VolunteerHome, BottomNavigation, HomeOrigin | Tabs, own completed sheet, legacy redirect checked; no hosted accept/progress mutation |
| Communication | features/rescue-communication + TrackingDetail + LiveMissions; supabase/tests/sos_communication.sql | Local SQL rollback passed; migration220001 not hosted; real messages/calls pending |
| Case map | volunteerCaseMapData, VolunteerCasesMap, VolunteerMap, GoogleBasemap; supabase/tests/volunteer_case_map.sql | Local SQL rollback passed; real basemap/unavailable state checked; migration220002/pins/phone pending |

Run frontend checks with `./scripts/test-user-web.ps1 -TestFiles @('src/...test.tsx')`
from repository root in PowerShell7, or omit TestFiles for the full suite. The
wrapper keeps normal isolation and removes its temporary sleep request on exit.
SQL suites use a disposable/authorised **local** PostgreSQL session, `psql -X -v
ON_ERROR_STOP=1`, and roll back their synthetic fixtures. Do not run them against
hosted data as an alternative to approval. Raw-applied migrations have not been
recorded in local Supabase CLI migration history; reconcile before future CLI use.

## Evidence levels

- **Controlled:** Vitest/Testing Library or Node fixtures. Providers, identity and
  database responses are mocked; these do not establish hosted RLS or delivery.
- **Local build/lint:** production compilation/static checks; no deployment.
- **Live browser:** normal local React entry points with existing hosted reads.
- **Hosted database:** explicit read-only SQL or separately approved transaction tests.
- **Physical device:** real phone/Windows receipt observed by the owner; keep dated.

## Overnight increments and repeatable checks

| ID / feature | Controlled cases and source | Normal viewing path | Live evidence this run |
| --- | --- | --- | --- |
| O1 Home owned SOS | `useHomeRequest.test.tsx`, `HomeRequestIntegration.test.tsx`, `CitizenHome.test.tsx`, `Track.test.tsx`: newest active/terminal fallback, summary only, empty/unavailable, 5s visible refresh, 10s timeout, no overlap, abort, UID change, automatic confirmed status | Citizen Home → Your rescue request → Track | Existing owned reference and Assigned state matched Track; no rescue mutation |
| O2 Home forecast | `useLocationForecast.test.tsx`, `LocationForecast.test.tsx`, `RainAdvisories.test.tsx`: cache-age expiry, visible polling, retained failure/stale retry, hour boundaries/counts, town races, cleanup | Citizen / Volunteer Home → Rainfall forecast / 7-day forecast | Real Klang forecast loaded with MYT fetch time; future threshold/lifecycle changes controlled |
| O3 Admin live views | `AdminQueueUpdates.test.tsx`, `LiveOpsUpdates.test.tsx`, `AdminApp.test.tsx`: all modes arrival/change/removal, broadcasts/fallback, hidden/resume/reconnect, notes/filters, one parent refresh, failure/denial, deferred drawer recovery | Admin SOS Queue / Live Ops / Missions / Dashboard | Reviewer session opened Queue and Missions; no new live arrival/mission transition generated |
| O4 Admin warnings | `AdminWeatherWarnings.test.tsx`, `officialWeatherWarnings.test.ts`, `OfficialWeatherWarnings.test.tsx`, `selangorWarnings.test.ts`: exact 30m boundary, validity start/expiry, malformed/future cache time, KL, duplicates, no match vs failed source, obsolete reads | Admin Weather & Alerts → Warning district | Existing feed had no active warnings; KL option filtered forecast town to KL. Positive warnings covered by fixtures |
| O5 Notification town | `WeatherPushPreferenceSync.test.tsx`, `citizenWeatherPreference.test.ts`, `CitizenPushSettings.test.tsx`, `WeatherNoticeScope.test.tsx`, `weatherPush.test.tsx`: save/fail/off, UID/town races, timeout/retry, disabled during pending save, held browser preflight, no stale RPC, saved-town vs browsed Alerts | Citizen Settings; passive saving/failure notice | KL confirmed, then Klang restored; read-only hosted preference returned Klang. Screenshot below. No forced push or physical delivery test |
| O6 Truthful copy / town links | `About.test.tsx`, `VolunteerHome.test.tsx`, `CitizenHome.test.tsx`, `navigation.test.ts`: actual services, no connected-AI claim, manual timestamps, saved-town shortcut despite old URL, KL territory | About; Volunteer Home → View live map; Citizen Home map caption | About copy, KL caption, Volunteer KL/Klang links checked. At 375×812 Volunteer app/document width 360, no horizontal document overflow |

Test filenames above are under `user-web/src/`; locate with `rg --files user-web/src`.
Focused counts overlap; do not sum them into a full-suite count.

### Commands

```powershell
# From user-web; runs the shared suite including Admin components
npm test -- --maxWorkers=1 --reporter=verbose
npm run build
npm run lint

# From admin-web
npm run build
npm run lint

# From repository root; fixtures only, does not fetch or replace manual files
node --test scripts/jps-klang-pilot.test.mjs scripts/jps-selangor-manual.test.mjs scripts/jps-rainfall-manual.test.mjs scripts/jkm-shelters-manual.test.mjs

# Windows / PowerShell 7: full suite with temporary idle-sleep protection
pwsh -NoProfile -File scripts/test-user-web.ps1
```

Historical overnight attempts: the normal Vitest thread-pool full run stalled without an assertion result during
the overnight run. It was stopped; a fresh fork-pool run was used instead. Do not
interpret the interrupted log as a pass. Individual focused thread runs passed. The fork retry also stalled after 254 passing
assertions across 53 files without a final summary; full regression was incomplete at that point.
The pool override was a diagnostic command, not an application/config change.
The later successful full run used the existing **thread** pool and isolation.
Windows sleep/resume events explain the overnight gaps; no pool change was needed.

## Existing function coverage and acceptance still needed

| Function | Automated / dated evidence | Remaining acceptance |
| --- | --- | --- |
| Auth / registration / approval | `AccessFlow`, `GoogleAccess`, onboarding and registration client tests; SQL/Edge suites in `supabase/tests` and `supabase/functions` | Real verification/reset email, first approval/later login across both methods, current pending/revoked/rejected denial, real phone |
| SOS / photos | SOS details/location/form/model, ReportPhotos and Track tests; historical live test in checklist | Cross-account/private-photo denial and idempotent retry against current deployment |
| Admin review / Volunteer claim / progress | Trusted server commands, SQL suites, UI fixtures; same-reference live progress sequence dated19Nov | Simultaneous two-Volunteer acceptance (existing SQL acceptance sequence is sequential), rejection/privacy/revocation integrated tests |
| In-app SOS Alerts / push | Alerts/history/client/worker fixtures; dated open Alerts sequence and earlier owner-confirmed Windows receipts | Separate current closed-tab weather and SOS tests; real phone/browser installation/support; no delivery guarantee from successful sender RPC |
| Selected town / GPS / nearby | Resolver/Header/store/map/nearby tests; [shared town cases](SHARED_TOWN_SELECTION_TEST_CASES.md), [nearby cases](LOCAL_WEATHER_UPDATES_TEST_CASES.md) | Real-phone GPS, denial/inaccuracy/resume. Selected town, not nearby warning browsing, controls notifications |
| Official warning matching | Shared parser/cache/UI tests; [official Alerts](OFFICIAL_WEATHER_ALERTS_TEST_CASES.md), [weather notifications](WEATHER_NOTIFICATION_TEST_CASES.md) | Qualifying current live bulletin, deduplicated actual sender delivery where separately authorised |
| Water / rainfall / PPS | Four Node fixture suites; manual guides and dated20Nov browser evidence | Authorised manual recapture with real source timestamps; no recurring retrieval approval inferred |
| Radar / spatial forecast | Radar and national spatial fixture/component tests; [map test cases](RAIN_FORECAST_MAP_TEST_CASES.md) | Real-phone playback/performance, numerical spatial quotas and distribution/licence review |
| AI enrichment / priority | Architecture only; no connected pipeline or evaluation | Contract/policy approval, trusted orchestration, failure handling and multilingual held-out evaluation |

## Runtime blockers and boundaries

Docker engine was unreachable and Deno unavailable. Local SQL/RLS/transaction and
Edge runtime tests were not executed this run. Do not substitute frontend mocks
for these checks or claim a rollback test ran on hosted production. Atomic claim
and Firebase validation exist in code; this is an evidence gap, not a claim that
those protections are absent.

No hosted SOS/approval/mission test records were created or changed overnight.
No deployment, push, schema, schedule, new provider or manual data replacement.
Existing labelled historical test records remain as documented in the checklist.

## Saved browser evidence

![Klang restored and notification target confirmed](reports/evidence/2026-11-22/settings-klang.jpg)

A later full-page screenshot attempt timed out; it is not included as evidence.
The temporary viewport override was reset. Desktop phone-width checks are not
physical-phone tests. Admin screenshots containing account/report facts were not
saved to this catalogue.
