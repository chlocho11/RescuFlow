# Rain forecast map integration — 21 November 2026

## Approved implementation and file ownership

The approved spatial preview is connected locally to the shared Citizen/Volunteer
Forecast layer. Open-Meteo forecasts and RainViewer observed radar remain separate
and mutually exclusive. Hourly playback stays in the existing mobile app frame.
The renderer is lazy loaded on activation; switching off disposes its own tiles,
requests, listeners and playback timer. No database writes, schedule or deployment.

- Renderer agent: `rainForecast.ts` and `rainForecast.test.ts`.
- Lead: shared map wiring, playback component/CSS, role/browser checks and docs.
- Verification: focused adapter/UI/lifecycle tests, type/build/lint, then real
  browser checks through Citizen Map and approved Volunteer Map.
- Commit: one local feature commit after verification; no push/deployment.

## Test cases and evidence

| ID | Scenario | Expected result | Evidence/status |
| --- | --- | --- | --- |
| RF01 | Citizen enables Forecast | Smooth rain overlay, own playback panel; station list hidden | Passed: shared route tests and Chrome real feed |
| RF02 | Approved Volunteer enables Forecast | Same shared overlay and player, within Volunteer frame | Passed: shared route tests and approved signed-in Chrome session |
| RF03 | Forecast → radar → Forecast | Exactly one precipitation overlay/player active; source labels remain distinct | Passed: automated lifecycle/UI tests and live Citizen switching; RainViewer past timestamps restored |
| RF04 | Play/pause/seek | Upcoming hourly frame changes, MYT label follows; pause and seek stop autoplay | Passed: timer/controller/UI tests; Citizen autoplay 15:00→22:00 MYT, Volunteer seek to next-day 02:00 MYT |
| RF05 | Pan/zoom | Viewport data refreshes without a fixed country rectangle; bounded zoom | Passed: controlled viewport tests and live Citizen Zoom in; extended real-phone gesture checks pending |
| RF06 | Tap valid zero/nonzero/missing point | Numeric mm/h including zero, or explicit Unavailable; never probability | Passed: controlled zero/missing tests; live Citizen 0.08 mm/h and Volunteer 0.06 mm/h at inspected points |
| RF07 | Metadata/tile failure and Retry | Honest error/retry; no synthetic rain; unrelated map layers remain usable | Passed: controlled renderer/UI failures and retry tests; no claim of live provider outage simulation |
| RF08 | Disable/unmount during pending fetch | Requests/timer/listeners/own overlay disposed; late callbacks ignored | Passed: controlled lifecycle tests; live switching removed Forecast UI |
| RF09 | Invalid/future/old metadata | Invalid future/run timestamps rejected; old source labelled stale | Passed: metadata tests include actual minute-only UTC format, invalid dates, half-hour rejection and stale source |
| RF10 | Narrow/desktop frame | Player, slider and attribution stay inside frame; no horizontal overflow | Passed: both roles at 375×812, player x=0…375 and bottom742 above navigation; desktop Volunteer 640px frame also contained player |

Automated test cases live next to implementation in `user-web/src/components/maps`.
Real browser and real-phone evidence are distinct; desktop emulation is not a
phone-browser acceptance test.

## Commands and results

- `npx vitest run src/components/maps/rainForecast.test.ts src/components/maps/ForecastPlayback.test.tsx src/components/maps/CitizenMap.test.tsx src/components/maps/GoogleBasemap.test.tsx src/pages/volunteer/VolunteerMap.test.tsx --reporter=dot`
  — **50 tests / five files passed**. This focused run includes existing map regressions.
- `npm run build` in `user-web` — passed; the existing large-bundle warning remains.
- Focused `oxlint` on the four changed map modules and four test files — passed.
- Final Chrome console checks for both roles returned no errors.
- No SOS/test records were created or altered. No deployment or schedule added.

## View and data flow

1. Citizen: Map → Forecast, or `/map?category=forecast`.
2. Approved Volunteer: Map → Flood → Forecast, or
   `/volunteer/map?category=forecast`. Pending restrictions remain enforced.
3. Play or drag the hourly slider; tap the map for a rainfall rate. Close returns
   focus to the Forecast toolbar button. Selecting Water level from Forecast
   enables that observation layer rather than inadvertently turning it off.
4. The browser lazy loads the pinned official spatial renderer on activation,
   fetches completed ECMWF metadata and reads the selected hour's spatial file.
   A padded viewport bounds the reads. Twelve future hourly frames use MYT labels.
   No forecast pointers or sample rain values are used.
5. Radar remains observed RainViewer data with its own timeline and attribution.
   Turning it on disposes the forecast renderer; turning Forecast on disables it.
   The Volunteer route retains its existing toolbar scope.

## Limits and deployment distinction

This is verified local application integration. Real-phone acceptance remains
pending. Metadata is fetched when the layer is activated or Retry is selected;
pan/zoom/hour changes read spatial blocks for the pinned run, not a new model run.
Toggle off/on to load the latest completed run. No recurring ingestion was added.

The runtime depends on official `@openmeteo/weather-map-layer@0.3.2` from UNPKG,
its worker/WASM assets and the public Open-Meteo S3 spatial origin. The renderer
is experimental and GPL-2.0; preserve attribution and applicable source/licence
obligations when distributing. Access is currently public without a new key;
spatial numerical quotas, transfer allowance and production SLA remain unconfirmed.
Do not describe it as unlimited free usage. Google Maps has separate existing
quotas. Source ages of 12 hours or more are labelled out of date; invalid or
insufficient upcoming-hour data is rejected rather than fabricated.

## Existing project test documentation

- [Whole-project status and dated verification evidence](RESCUE_FLOW_CHECKLIST.md).
- [Spatial preview source/access/quota investigation](OPEN_METEO_SPATIAL_PREVIEW.md).
- User UI tests: `user-web/src/**/*.test.ts(x)`; run `npm test` in `user-web`.
- Supabase command/security checks: `supabase/tests/*.sql`; use the documented
  target database workflow, not a production test run by default.
- Manual collector tests: `scripts/*.test.mjs`; use Node's test runner.
- There is no claim that these files form a complete CP2 acceptance/evaluation
  suite. AI, real-phone, device lifecycle and deployment checks remain scoped
  separately in the checklist.
