# Shared JPS readings and selected historical rainfall — 1 December 2026

Owner requested refreshed water/rainfall data and whole-app consistency, then specifically selected **30 November rainfall**, the strongest available one-hour readings in **Klang and Subang Jaya**, and **each area's own peak with clear dates**.

## Final readings

| Dataset | Result |
| --- | --- |
| Water level | 67 verified station identities retained; 66 numeric readings, one missing. Retrieved 1 December at 08:41 MYT. Actual observation times span 02:00–08:30 MYT; old readings remain old. |
| Klang historical rainfall | 2.0 mm in the preceding hour at Taman Desa Kemuning, **30 November 09:20 MYT**. |
| Subang-area historical rainfall | 44.0 mm in the preceding hour at Taman Mayang (F2), **30 November 07:15 MYT**. |

The Subang-area selection follows the existing map rule: Petaling district stations within 30 km of the approved Subang Jaya town point. Klang follows its existing district filter. These are maxima from validated available histories, not a guarantee of complete source coverage. Of 306 public histories, 298 supplied usable date rows; all 22 Klang histories and 37 Petaling histories had usable rows. The two chosen peaks were independently matched to the raw official `chourly` rows, station identity and time. Klang's 2 mm is not labelled heavy rain.

Each approved area's station list uses that area's own chosen time. Other station records retain observations at the Subang period for context. No station's individual peak is silently combined into an apparently simultaneous scene. The file retains all 306 identities: 250 values at their selected periods and 56 unavailable values, including stations with no exact-time row. Missing values stay missing. Retrieval time never replaces observation time.

## Consistency changes

- Guest/Citizen/Volunteer use the existing shared Home, Map loaders and observation selector. Historical Home picks the marked area peak within its actual district; it does not replace current measurements when fresh measurements exist.
- Home visibly labels historical readings and their actual dates/times. Map links select the same station and value. Historical rainfall does not generate a current rainfall alert or count as fresh SOS evidence.
- Map now shows loading while a linked station is being fetched, rather than briefly claiming it is unavailable. Genuine absence and retrieval failure remain separate states. Local commit `b875784` contains this focused fix and its regressions; unrelated gauge markup was excluded.
- Existing Admin SOS evidence snapshots remain immutable. The approved Cloud Run worker now bundles the exact same final water/rainfall files for new evidence selection. Existing freshness checks still exclude 30 November rainfall from current evidence; neither monitoring nor model output was fabricated to increase coverage.
- Weather animations, Open-Meteo current estimates, forecasts and official warnings remain separate sources with their existing labels. No historical rainfall warning is presented as an active warning.

## Verification

- 16 offline collector/history tests passed: real-date parsing, source identity, measured zeros, missing/negative values, duplicate rejection, district/town scope, common time within an area and distinct peak times between areas.
- 53 focused UI tests passed across loaders, Home observation selection, shared Citizen/Volunteer Home and Map. New deferred-read regressions failed before the Map fix; the historical-date regression failed before its visible label was added.
- Nine offline AI evidence adapter tests passed. No paid AI calls or new SOS reports were made.
- User app type check/production build passed. Lint exited successfully with existing warnings; unrelated lint cleanup was not included.
- Actual Guest Home → Map in Subang verified **44.0 mm / 30 November 07:15** and selected Taman Mayang. A 375 × 812 viewport check exercised the historical labels and Map link. Actual signed-in Citizen Home → Map in Klang verified **2.0 mm / 30 November 09:20** and selected Taman Desa Kemuning. Volunteer reuse was verified through the shared component tests; no separate signed-in Volunteer browser acceptance is claimed.
- Final Cloud Run revision `rescuflow-sos-ai-00005-2ct` is ready, latest-created equals latest-ready, health `configuration_ready`. Image digest `sha256:fefdaf379e7c1815daca72f4150c91db2bc2952511e26f1cac6c4405d60e6434`. Container/local file hashes matched exactly. Existing allowance stayed at three attempts / US$0.00311775; US$1 / 100 calls / 28 January expiry unchanged.

Windows refused replacement of files opened by the local environment. The already-fetched snapshots were validated, backed up privately, written and revalidated without repeating the source collection. Temporary publication files were removed. This did not require source identity checks or access controls to be relaxed.

This is a **manual snapshot update**, not recurring JPS retrieval. No migration, schedule, frontend deployment or paid provider call was added. Water observations age normally and can now be stale. Historical rainfall deliberately remains historical. The localhost frontend and existing hosted AI worker have the final snapshot; a separately hosted frontend was not deployed.

## View

- [Home](http://localhost:5173/): select Klang or Subang Jaya and tap its rainfall value.
- [Klang rainfall map](http://localhost:5173/map?area=Klang&category=rainfall&record=jps-rain-SEL-DESAKEMUNING).
- [Subang rainfall map](http://localhost:5173/map?area=Subang+Jaya&category=rainfall&record=jps-rain-SEL-27896).
- [Official raw peak verification](evidence/2026-12-01-jps-refresh/historical-source-check.json), [snapshot summary](evidence/2026-12-01-jps-refresh/final-snapshot-summary.json), [cloud readiness and hashes](evidence/2026-12-01-jps-refresh/cloud-status-final.json).

![Historical Subang Home](evidence/2026-12-01-jps-refresh/historical-subang-home.jpg)

![Matching historical Map record](evidence/2026-12-01-jps-refresh/historical-subang-map.jpg)
