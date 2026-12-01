# Nearby station notifications and app-wide access — 1 December 2026

## Implemented

- Guest, Citizen and Volunteer share recent measured water-level and rainfall alerts for the selected Home town. The existing 30 km radius is reused. Distances are approximate straight-line distances from that town's approved centre, explicitly labelled **from Klang / from Subang Jaya**, not from an uncollected exact GPS position.
- Water level: each station's validated JPS Warning and Danger thresholds. An Alert-only level below Warning does not create a Warning notification. A river gauge level is not flood depth at a home.
- Rainfall: existing Map application categories, **11–30 mm in one hour = Warning**, **over 30 mm = Danger**. These measured categories are separate from official MET Malaysia warnings and forecast advisories.
- Only usable numeric observations less than 30 minutes old are eligible. Missing, future, stale, historical-peak, sample, out-of-radius and conflicting duplicate readings do not generate active alerts. Newest normal observations suppress older elevated duplicates.
- Yellow triangle Warning icons and red octagonal Danger icons; Danger first, then distance. Cards show station, value, distance and the real observation time, with a link to that same Map station.
- Shared state supplies cards, bell counts and the in-app notice on every UserShell page. Read/dismiss state is scoped to identity, town and Malaysian date. Same active severity is deduplicated across refreshed readings. A confirmed clear rearms a later crossing. Dataset-specific failures retain only that dataset's acknowledgements and do not manufacture new alerts.
- Alerts remain viewable when banners are disabled; pop-up notices respect the existing banner preference. Existing rescue and official-weather updates remain separate.
- Reused notification bell on Home and ordinary headers, with floating access on Map and Alarm. Citizen/Volunteer destinations, 44 px targets, focus/press/hover states and reduced-motion behaviour are retained.

## Verification

- 10 selector test groups passed: water/rain thresholds, 30-minute and 30 km boundaries, invalid values, chronology, duplicate conflicts, sorting and stable identity.
- Six provider and four presentation tests passed: per-user read state, immediate location isolation, exact expiry, clear/new crossing, partial/total source failures, icons, both role links, disabled banners and timeout/new-crossing behaviour.
- 16 shared bell/HomeHeader/UserShell/route-access tests passed with normal test isolation. Seven existing Citizen Alerts and weather-scope checks passed. Final route-test refinement also passed separately.
- Vite production bundle passed. Full TypeScript build reports only the pre-existing unsupported exact option in `src/test/AdminAiRoute.test.tsx:120`; that unrelated file was left unchanged.
- Chrome touch emulation at **375 px and 320 px**: normal Map bell, no horizontal overflow, controlled Danger and Warning cards, map links and a Danger pop-up while Map was open. A clearly labelled controlled fixture showed 3.50 m Danger and 15.0 mm Warning at the same verified station area, approximately 9.4 km from Klang. Volunteer Alerts linked to Volunteer Map. Those were synthetic browser-response checks, not actual observations. Original browser fetching, town selection and test-created read receipts were restored afterwards. No synthetic backend records or monitoring snapshots were written.
- No paid AI call, push delivery test, device permission change, database migration, deployment or recurring JPS source retrieval. This is an **open-app notification increment**. Existing saved snapshots are re-read; only the separately implemented explicit refresh operation retrieves JPS.

## View

- [Citizen / Guest Alerts](http://127.0.0.1:5173/alerts)
- [Volunteer Alerts](http://127.0.0.1:5173/volunteer/alerts)
- [Map](http://127.0.0.1:5173/map) — bell at the upper right

No active alert is manufactured when the loaded snapshot has no qualifying recent station observations. Closed-tab/device push for these new measured categories requires its own hosted dispatcher and delivery verification; it is not claimed here.
