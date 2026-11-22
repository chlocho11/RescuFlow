# RescuFlow user web

Mobile-first Citizen and Volunteer application using React, Vite and TypeScript.
The approved product guidance is in ../AGENTS.md, ../DESIGN.md and the v3 handover.

## Current application guide — 22 November 2026

Firebase Authentication supplies identity; Supabase stores profiles, original SOS,
private photos, review decisions and Volunteer missions. Current Home uses the
owned Track source for request summaries. Home forecasts refresh at cache expiry
while visible and recover on resume. Citizen Settings shows the selected town and
whether its notification target is confirmed, pending, failed or off.

| Entry point | Current behavior |
| --- | --- |
| `/`, `/map`, `/alerts` | Citizen Home, shared flood layers and town-aware Alerts |
| `/access`, `/login`, `/signup`, `/reset-password` | Firebase Citizen identity |
| `/sos`, `/track`, `/requests/:id` | Protected saved SOS and server-confirmed tracking |
| `/profile`, `/settings`, `/about` | Profile, browser notification settings and current implementation explanation |
| `/volunteer/login`, `/volunteer/signup`, `/volunteer/account` | Firebase identity, application and approval status |
| `/volunteer/home`, `/volunteer/map`, `/volunteer/activity` | Approved Volunteer Home, cases/layers and mission progress |
| `/volunteer/missions`, `/volunteer/missions/:id` | Protected approved mission list/details |
| `/admin/` on port 5174 | Separate reviewer-protected Admin application |

Use the same existing host (`localhost` or `127.0.0.1`) as your signed-in browser;
these are different browser origins and may have different saved sessions/towns.
Start from `npm run dev` in this directory; start Admin separately in `admin-web`.
The six overnight features are **local commits only**, not a new hosted release.
No JPS/JKM refresh, database migration, push or deployment occurred in that run.

AI analysis and approval email delivery are not connected. Browser push depends
on permission and device support; foreground location and external navigation do
not guarantee background tracking or flood-safe routing. Manual observations keep
their actual source times. Admin warning cards auto-refresh; its separate hourly
forecast panel retains its existing town/manual-refresh behavior.

- [Current status and remaining acceptance](../docs/RESCUE_FLOW_CHECKLIST.md)
- [Reproducible test catalogue](../docs/RESCUE_FLOW_TEST_CATALOGUE.md)
- [Overnight report and viewing guide](../docs/reports/2026-11-22-morning-report.md)
- [Completed full regression and Windows sleep diagnosis](../docs/reports/2026-11-22-regression-report.md)

On Windows with PowerShell 7, run `pwsh -NoProfile -File scripts/test-user-web.ps1`
from the repository root for the complete shared test suite with temporary idle-
sleep protection and JSON/console reports. Keep the laptop plugged in and lid open.
The wrapper releases its requests afterward without changing permanent power settings.

## Rain forecast map layer — 21 November 2026

Citizen **Map → Forecast** and approved Volunteer **Map → Flood → Forecast**
now display the shared Open-Meteo spatial rain layer. The map opens over Malaysia,
including Sabah and Sarawak, with smooth colours, twelve hourly frames, MYT time,
point readings in mm/h and source timestamps. The player stays above bottom
navigation inside the app frame. Radar and Forecast have separate sources and
timelines; enabling one disables the other where radar is available.

The external renderer loads only on activation. Reads follow the visible map;
there is no new backend ingestion, schedule or hosted deployment. Spatial quotas
remain unconfirmed and the pinned renderer remains experimental. See the
[executed test cases and verification guide](../docs/RAIN_FORECAST_MAP_TEST_CASES.md)
for commands, live-browser evidence, source/licence details and remaining limits.

## Active flood shelters — 20 November 2026

Citizen and Volunteer Map → Shelters / PPS now read active flood PPS from JKM.
The compact cards show name, district/mukim, people/families housed, occupancy
percentage, opening label, and JKM update time. Disaster type is filtered before
display and has no UI field. The area selector covers Selangor and Kuala Lumpur;
cards are ordered nearest to the selected location. View on map focuses a pin
inside the shared app frame. Navigate opens Google Maps from the user's location
to the exact public JKM coordinates.

Run `node scripts/jkm-shelters-manual.mjs` from the repository root, then reload
the map. It reads each region's flood dashboard and its public active table/map,
matches PPS identities, validates counts/coordinates, and atomically replaces
`public/data/jkm-shelters.json`. Any regional failure preserves the complete last
successful file. JKM's source update time remains separate from retrieval time.
The browser loads the saved file; no JKM credentials, Supabase writes, background
schedule, or hosted deployment are added. Occupancy percentages are not a count
of available beds. See [manual shelter guide](../docs/JKM_SHELTER_MANUAL_UPDATES.md).

## Manual JPS rainfall — 20 November 2026

Citizen and Volunteer Map → Rainfall use all 306 JPS-listed entries (243 Selangor,
63 in the Kuala Lumpur listing). Rows show JPS-reported last-hour millimetres,
district, and the actual MYT observation date/time. Zero is retained; missing
readings show Unavailable. The list is nearest to the selected location first
and has a district filter. Tap a station to enlarge the map inside the app frame
and reveal its reading beside the pin; other numeric labels stay hidden until
hover or selection. F2 entries remain separate source identities.

From the repository root, run `node scripts/jps-rainfall-manual.mjs`, then reload
the map. See [manual rainfall guide](../docs/JPS_RAINFALL_MANUAL_UPDATES.md) for
source validation and known table/history differences. The command replaces
`public/data/jps-rainfall.json` once. No Supabase import, schedule, or deployment
is added. Measured rainfall remains separate from forecast probability and warnings.

## Manual Selangor water levels — 20 November 2026

Citizen and Volunteer Map → Water level now display the 67 verified JPS stations.
Each row shows the measured level or Unavailable, district, and actual MYT
observation date/time. Selecting a station enlarges the map and reveals its
reading beside the pin. Other numeric pin labels appear on hover; no station
details sheet or screenshot is required. Station-specific JPS thresholds control
colours only while observations are sufficiently recent; otherwise icons are neutral.

Run `node scripts/jps-selangor-manual.mjs` from the repository root to retrieve
once, then reload the map. See [manual update guide](../docs/JPS_MANUAL_UPDATES.md).
This uses `public/data/jps-water-levels.json`; no Docker, database write, JPS
schedule, or hosted deployment is added. Rainfall and official warnings stay separate.

## Historical migration milestone — 4 November 2026

This dated milestone is retained for history. Its then-future rescue/Realtime
increments are now implemented; the current application guide above supersedes it.

Firebase Authentication stays. The active registration adapter now uses Supabase
PostgreSQL, private Storage and Edge Functions/database transactions. Existing
registration data/files were migrated and verified; Firebase originals are retained
for rollback. `onboardingFirebase.ts` is an unused historical adapter, not an active
fallback. New Supabase writes require reconciliation before any rollback. See
`../supabase/README.md` for implementation, tests and remaining scope. Browser
OAuth/email/mobile acceptance remains pending; live SDK and SQL checks passed.
Billing and old cloud resource deletion remain unchanged. Realtime subscriptions,
Admin approval and operational SOS/mission commands are separate increments.

## Live weather and flood data implementation plan — 9 November 2026

### Planned implementation order

1. [x] **Verify the expanded location catalogue and Open-Meteo coverage.**
   Cover all nine Selangor districts plus Kuala Lumpur. Review the proposed
   city and town catalogue below. The live check passed for all 92 approved
   locations on 9 November 2026. Request 25 hourly rows, discard
   the current hour and confirm 24 future rows in Malaysia time with temperature,
   weather code, precipitation probability, rain and showers. Confirm seven
   daily forecasts with weather codes and low–high temperatures. Credit
   Open-Meteo under CC BY 4.0 and record any data transformations.
   [Forecast API](https://open-meteo.com/en/docs) · [Usage limits](https://open-meteo.com/en/pricing)
2. [x] **Update Citizen Home and Select Location.** Start the selector with the
   complete approved A–Z list. Filter by place name, alias or district as the
   user types, and show the district or territory alongside each result.
   Use Open-Meteo for both forecast views. Keep the
   existing blue Home panel and add a 24-hour horizontal scroller with rounded
   hourly tiles. Put the **Chance of rain** line and percentages in a white
   rounded box beneath the tiles. Scroll the chart and tiles together so each
   point stays aligned with its hour. Below the panel, add a collapsed
   **7-day forecast** row styled like **River level**. Opening it shows the
   daily outlook and low–high temperatures. Keep official MET Malaysia warnings
   in their own card. Update the forecast when the selected area changes.
   The local production build was verified in Edge with live responses for
   Subang Jaya and Kuala Lumpur before the Supabase cache was added.
3. [x] **Verify refresh and failure states.** Fetch and validate forecasts
   server-side through Supabase and cache by location. Target a 15-minute
   refresh for frequently used locations and fetch other locations on demand
   with cache reuse. Verify a scheduled run and compare Home with the provider.
   Show each source and its own fetch time. Retain the last successful result
   on failure and distinguish stale data, unavailable data and a successful
   warning check with no matching active warnings.
   Citizen Home now reads the `location-forecast` Edge Function. It caches by
   approved location, and Supabase Cron schedules `open-meteo-location-refresh`
   every 15 minutes for Petaling Jaya, Subang Jaya, Klang and Kuala Lumpur.
   Other places load on selection and reuse recent results. Each location can
   claim at most one provider refresh per quarter-hour. A failed provider fetch
   preserves the last successful snapshot. If part of that snapshot has passed,
   the screen shows only the remaining forecast and labels it stale.
   The first automatic run succeeded at 15:00 MYT on 9 November 2026 and
   populated all four scheduled locations without a manual trigger. Citizen
   Home reads the updated cache on page load or location change.
4. [x] **Check radar and add the overlay if verified.** Confirm RainViewer
   coverage over Selangor at the supported regional zoom and check reuse terms.
   Add a toggle, frame timestamp and recent-frame playback to the existing
   [Citizen map](src/components/maps/CitizenMap.tsx). Use coloured radar tiles
   over the basemap and show a distinct state for missing coverage.
   [RainViewer tile docs](https://www.rainviewer.com/api/weather-maps-api.html)
   Citizen Map's Flood mode now opens radar at regional zoom 7 and restores
   the previous zoom when radar is switched off. Playback uses the six latest
   available past frames, with Malaysia-time timestamps and visible RainViewer
   attribution. A coverage mask check at the map centre distinguishes missing
   coverage from a dry radar frame. The local production build was verified in
   Edge with live Selangor tiles and an uncovered Indian Ocean test point.
5. [ ] **Verify JPS river and rainfall readings.** Check for a fresh,
   authorised feed from [Public InfoBanjir](https://publicinfobanjir.water.gov.my/).
   The earlier Petaling API check returned river readings from February 2024.
   Once verified, add station markers with observation time and source. Show
   river level in metres and measured rainfall in millimetres with its
   accumulation period. Confirm automated retrieval and reuse before scraping.
6. [ ] **Verify active PPS locations.** Check access to an official JKM feed
   with shelter coordinates and current active status. Add verified active
   shelter markers with a status timestamp. Use the official lookup link
   while feed access is pending.
   [Official active PPS lookup](https://www.malaysia.gov.my/my/digital-services/semakan-pusat-pemindahan-sementara-pps-aktif)

On the map, official MET Malaysia warnings can highlight a district when the
warning clearly identifies it. Otherwise, show the official text and validity
period in a panel. Keep recent radar, measured station readings and forecast
rain distinct. SOS and mission integration is a separate increment.

### Approved A–Z forecast locations

The catalogue covers cities and towns in Selangor and includes Kuala Lumpur
as one federal-territory entry. It starts with the Selangor gazetteer's
`Bandar` and `Pekan` records, supplemented by established city and town names
from state references. Repeated records and alternate spellings are consolidated
under a single display name where they refer to the same place. Coordinates
are representative forecast points. Source IDs refer to gazetteer row numbers
or GeoNames IDs returned by Open-Meteo geocoding. Seri Kembangan's selected
point is in Petaling according to the district office.

All 92 points passed the live Open-Meteo check in eight batches. Each point
returned 24 future hourly rows from 9 November at 15:00 to 10 November at
14:00 MYT and seven daily rows from 9 to 15 November 2026. Temperature,
weather codes, precipitation probability, rain, showers and daily lows and
highs were present for every location.

[Selangor MyGeoName gazetteer](https://mygeoname.mygeoportal.gov.my/exportpdffasa3.jsp?kodnegeri=10) ·
[Selangor local authorities](https://jkrdaerah.selangor.gov.my/portal/public/pages/98) ·
[Selangor districts and towns](https://www.visitselangor.com/information/districts-map/) ·
[Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) ·
[Petaling district office](https://petaling.selangor.gov.my/index.php/pages/view/13?mid=89)

| Location | District or territory | Latitude | Longitude | Coordinate source |
| --- | --- | ---: | ---: | --- |
| Ampang | Hulu Langat | 3.149418 | 101.760256 | MyGeoName 35 |
| Antara Gapi | Hulu Selangor | 3.42134 | 101.629884 | MyGeoName 45 |
| Bagan Nakhoda Omar | Sabak Bernam | 3.776115 | 100.881751 | MyGeoName 1515 |
| Bagan Terap | Sabak Bernam | 3.749507 | 101.056014 | MyGeoName 1516 |
| Bandar 16 Sierra | Sepang | 2.97053496 | 101.65363588 | MyGeoName 19 |
| Bandar Baru Bangi | Hulu Langat | 2.937729 | 101.766295 | MyGeoName 40 |
| Bandar Baru Klang | Klang | 3.06120851 | 101.46675584 | MyGeoName 5 |
| Bandar Baru Kuala Selangor | Kuala Selangor | 3.32988917 | 101.25539666 | MyGeoName 14 |
| Bandar Baru Lembah Selatan | Sepang | 2.90913226 | 101.75703737 | MyGeoName 20 |
| Bandar Baru Salak Tinggi | Sepang | 2.81573641 | 101.73034193 | MyGeoName 21 |
| Bandar Baru Sungai Buloh | Petaling | 3.212046 | 101.564094 | MyGeoName 15 |
| Bandar Bernam Jaya | Hulu Selangor | 3.683257 | 101.516607 | MyGeoName 46 |
| Bandar Bukit Puchong 2 | Sepang | 2.97295946 | 101.62269028 | MyGeoName 23 |
| Bandar Bukit Raja | Klang | 3.07931101 | 101.42879018 | MyGeoName 6 |
| Bandar Cyber South | Sepang | 2.87174986 | 101.65952172 | MyGeoName 24 |
| Bandar Damai Perdana | Hulu Langat | 3.047229 | 101.737495 | MyGeoName 36 |
| Bandar Lembah Beringin | Hulu Selangor | 3.578229 | 101.534551 | MyGeoName 49 |
| Bandar Mahkota Banting | Kuala Langat | 2.826952 | 101.566662 | MyGeoName 1501 |
| Bandar Mahkota Cheras | Hulu Langat | 3.054452 | 101.78944 | MyGeoName 37 |
| Bandar Nusaputra | Sepang | 2.93115301 | 101.613483 | MyGeoName 26 |
| Bandar Serenia | Sepang | 2.84503368 | 101.70064042 | MyGeoName 27 |
| Bandar Seri Ehsan | Kuala Langat | 2.772229 | 101.629995 | MyGeoName 1502 |
| Bandar Sri Damansara | Petaling | 3.188218 | 101.614709 | MyGeoName 1511 |
| Bandar Sungai Buaya | Hulu Selangor | 3.39104 | 101.500311 | MyGeoName 50 |
| Bandar Sungai Long | Hulu Langat | 3.048063 | 101.798051 | MyGeoName 38 |
| Bandar Sunsuria | Sepang | 2.83743587 | 101.70178177 | MyGeoName 28 |
| Bandar Tun Hussein Onn | Hulu Langat | 3.051118 | 101.756662 | MyGeoName 39 |
| Bandar Utama Damansara | Petaling | 3.124236 | 101.603962 | MyGeoName 1513 |
| Bangi | Hulu Langat | 2.900077 | 101.784656 | MyGeoName 1530 |
| Banting | Kuala Langat | 2.808779 | 101.49545 | MyGeoName 13 |
| Batang Kali | Hulu Selangor | 3.458313 | 101.654106 | MyGeoName 51 |
| Batu | Gombak | 3.264528 | 101.669605 | MyGeoName 1 |
| Batu 18 Hulu Langat | Hulu Langat | 3.16473512 | 101.84783254 | MyGeoName 1531 |
| Batu Arang | Gombak | 3.312393 | 101.474712 | MyGeoName 1494 |
| Batu Caves | Gombak | 3.235176 | 101.671044 | MyGeoName 1495 |
| Beranang | Hulu Langat | 2.86842017 | 101.87106276 | MyGeoName 1528 |
| Bernam Jaya | Hulu Selangor | 3.65204905 | 101.53569245 | MyGeoName 52 |
| Bestari Jaya | Kuala Selangor | 3.378026 | 101.404139 | MyGeoName 1504 |
| Bukit Beruntung | Hulu Selangor | 3.43223 | 101.560264 | MyGeoName 48 |
| Bukit Sentosa | Hulu Selangor | 3.41592784 | 101.55303728 | MyGeoName 47 |
| Cyberjaya | Sepang | 2.92275384 | 101.64244141 | MyGeoName 30 |
| Dengkil | Sepang | 2.85884508 | 101.67905742 | MyGeoName 1524 |
| Gombak Setia | Gombak | 3.220384 | 101.713917 | MyGeoName 1496 |
| Hulu Bernam | Hulu Selangor | 3.673905 | 101.511156 | MyGeoName 1534 |
| Hulu Langat | Hulu Langat | 3.113046 | 101.812709 | MyGeoName 1529 |
| Hulu Yam Bharu | Hulu Selangor | 3.431835 | 101.653303 | MyGeoName 1535 |
| Hulu Yam Lama | Hulu Selangor | 3.453353 | 101.636258 | MyGeoName 1536 |
| Ijok | Kuala Selangor | 3.31667 | 101.4 | GeoNames 1769014 |
| IOI Resort City | Sepang | 2.9686097 | 101.71540948 | MyGeoName 32 |
| Jeram | Kuala Selangor | 3.22381 | 101.309744 | MyGeoName 1505 |
| Kajang | Hulu Langat | 2.996115 | 101.782536 | MyGeoName 43 |
| Kalumpang | Hulu Selangor | 3.636442 | 101.570732 | MyGeoName 1539 |
| Kapar | Klang | 3.136906 | 101.37691 | MyGeoName 9 |
| Kerling | Hulu Selangor | 3.59211628 | 101.60451946 | MyGeoName 1537 |
| Klang | Klang | 3.041582 | 101.442338 | MyGeoName 8 |
| Kota Warisan | Sepang | 2.82346253 | 101.69874551 | MyGeoName 33 |
| Kuala Kubu Baharu | Hulu Selangor | 3.56397713 | 101.65922326 | MyGeoName 1538 |
| Kuala Lumpur | Federal Territory of Kuala Lumpur | 3.1412 | 101.68653 | GeoNames 1735161 |
| Kuala Selangor | Kuala Selangor | 3.35 | 101.25 | GeoNames 1732891 |
| Meru | Klang | 3.13622 | 101.4394 | GeoNames 1732902 |
| Morib | Kuala Langat | 2.751012 | 101.444113 | MyGeoName 1503 |
| Pasir Panjang | Sabak Bernam | 3.563922 | 101.076503 | MyGeoName 1517 |
| Pasir Penambang | Kuala Selangor | 3.350027 | 101.252678 | MyGeoName 1507 |
| Pekan Kuala Sungai Buluh | Kuala Selangor | 3.25706542 | 101.30715292 | MyGeoName 1506 |
| Pekan Sungai Buluh | Kuala Selangor | 3.266114 | 101.297793 | MyGeoName 1508 |
| Pelabuhan Klang | Klang | 2.99807478 | 101.39828876 | MyGeoName 11 |
| Petaling Jaya | Petaling | 3.10726 | 101.60671 | GeoNames 1735158 |
| Puchong | Petaling | 3.01902439 | 101.61346159 | MyGeoName 1514 |
| Pusat Bandar Klang Utara | Klang | 3.05725537 | 101.44980099 | MyGeoName 12 |
| Rasa | Hulu Selangor | 3.497272 | 101.629947 | MyGeoName 1541 |
| Rawang | Gombak | 3.3213 | 101.5767 | GeoNames 1735150 |
| Sabak Bernam | Sabak Bernam | 3.76804 | 100.98235 | MyGeoName 1518 |
| Salak | Sepang | 2.78198638 | 101.75052049 | MyGeoName 1526 |
| Saujana KLIA | Sepang | 2.818647 | 101.68738 | MyGeoName 34 |
| Sekinchan | Sabak Bernam | 3.517584 | 101.095533 | MyGeoName 1519 |
| Selayang Baru | Gombak | 3.247555 | 101.666758 | MyGeoName 1497 |
| Selayang Baru Utara | Gombak | 3.26131 | 101.659247 | MyGeoName 3 |
| Semenyih | Hulu Langat | 2.949762 | 101.841809 | MyGeoName 44 |
| Sepang | Sepang | 2.69085754 | 101.751321 | MyGeoName 1525 |
| Serendah | Hulu Selangor | 3.3646 | 101.6041 | GeoNames 1735148 |
| Seri Kembangan | Petaling | 3.03333 | 101.71667 | GeoNames 1744246 |
| Shah Alam | Petaling | 3.074311 | 101.512499 | MyGeoName 16 |
| Sierramas | Gombak | 3.207756 | 101.590944 | MyGeoName 4 |
| Subang Jaya | Petaling | 3.04384 | 101.58062 | GeoNames 8504423 |
| Subang Perdana | Petaling | 3.153483 | 101.540149 | MyGeoName 17 |
| Sungai Besar | Sabak Bernam | 3.672851 | 100.986706 | MyGeoName 1521 |
| Sungai Buloh | Petaling | 3.206374 | 101.574077 | MyGeoName 18 |
| Sungai Nibong | Sabak Bernam | 3.603572 | 101.061768 | MyGeoName 1522 |
| Sungai Pelek | Sepang | 2.64146878 | 101.71534966 | MyGeoName 1527 |
| Sungai Sepintas | Sabak Bernam | 3.780102 | 101.027087 | MyGeoName 1523 |
| Taman Melawati | Gombak | 3.22487 | 101.744822 | MyGeoName 1498 |
| Tanjung Karang | Kuala Selangor | 3.424077 | 101.183251 | MyGeoName 1509 |

### Local Klang river snapshot

With Docker running, start local Supabase from the repository root and import
the verified 9 November snapshot once:

```powershell
npx.cmd supabase start
npx.cmd supabase db query --file supabase/local/klang-river-snapshot.sql
```

The import contains four rows for three gauges. Kg. Lombong's 21:45 MYT
observation is missing, and its 21:30 MYT value of 1.02 m is a separate row.
The primary key keeps repeated imports from duplicating observations.

Add the local stack's **publishable** key as `VITE_LOCAL_JPS_PUBLISHABLE_KEY`
in `user-web/.env.local`, then start the user web dev server and open
`http://127.0.0.1:5173/map?area=Klang&category=station`. The normal **Water
level** layer reads the saved stations from Supabase on `127.0.0.1:54321`
and replaces the sample water-level pins when the local key is configured.
The Flood warnings tab links separately to the official JPS page, and the
import contains river observations only.

Open **Water level** and select a station to see the observation time and
level. The map labels a measured value **stale** if the JPS observation is
at least 30 minutes old when the map loads. A missing observation is shown
separately from the last available value.

### Current hosted MET Malaysia integration

The Petaling district forecast uses MET Malaysia location ID `Ds057`. Citizen
Home reads the latest stored forecast and marks it stale after 30 minutes.
To enable it on a Supabase project, apply the weather forecast migration, set a
dedicated server-only `WEATHER_REFRESH_SECRET`, and deploy `weather-refresh`.
Invoke it with POST and the refresh secret as a bearer token. A successful
refresh returns HTTP 204. Hosted RescuFlow runs this POST every 15 minutes
through the `petaling-forecast-refresh` Supabase Cron job. The job reads its
dedicated bearer token from Vault. The first automatic run succeeded at
01:45 MYT on 9 November 2026 and updated the stored forecast at 01:45:04 MYT.

The same refresh now checks MET Malaysia's warning feed. Citizen Home shows
active thunderstorm and continuous rain warnings that explicitly list Petaling
under Selangor in the provider's area text. The warning cache has its own fetch
timestamp, and the page distinguishes no matching active warnings from stale
or unavailable data. A live check at 01:56 MYT on 9 November 2026 returned no
matching records and verified that state on Citizen Home in Edge.

## Historical Firebase registration persistence — 27 October 2026

The current source connects verified Firebase accounts to private Citizen profiles
and pending Volunteer applications through callable Functions. Volunteer uploads
are PDF/JPEG/PNG, up to 5 MiB each. Saved records load from Firestore after login;
IC data is not persisted to browser disk. Google and email/password sign-in remain
the approved authentication methods. Phone numbers are unverified contact details.

The registration backend and rules are deployed to `rescuflow`. Live SDK checks
passed for Citizen save/reload and Volunteer uploads/pending status/private access;
their disposable data was removed. Browser OAuth/email and mobile acceptance
remain to be checked. See
`../functions/README.md` for rules, schema, emulator checks and deployment steps.
Approval, Volunteer IDs and operational SOS/mission actions remain unconnected.
The older authentication notes below describe the earlier integration stage.

## Current authentication — 25 October 2026

`/login` and `/volunteer/login` now use real Firebase Google popup sign-in against
the `rescuflow` project. `/account` and `/volunteer/account` display the name and
email reported by Firebase. `GoogleProvider` observes Firebase auth restoration
and calls Firebase sign-out; it cannot create a synthetic authenticated session.
Google account control does not verify contact phone numbers or Volunteer approval.
Private scenario workflows are blocked for real users until profiles, storage,
rules and trusted commands are implemented. Admin retains its separate preview.

Enable Google in Firebase Authentication, select a support email, and authorise
`localhost` in Authentication Settings. Use `http://localhost:5173/login` for local
testing. Allow sign-in popups. No Firebase emulator is needed for Google sign-in.
Never enter a Google password into RescuFlow; complete Google's own sign-in window.
Popup cancellation, blocking, network, provider and domain failures are displayed.
Firebase's browser-local persistence restores sign-in after refresh, subject to
browser storage availability. Real mobile/browser popup behaviour still needs testing.

Manual acceptance: sign in, confirm the account page and the same UID in Firebase
Console Authentication Users, refresh, sign out, and confirm restricted URLs
return to login. A real Google account sign-in must be completed by the owner;
unit tests mock the provider and cannot establish OAuth success.

The route table and phone-preview notes below describe historical frontend work
and are superseded by this section for authentication. The development phone
emulator remains isolated and is not the current product login.

## Run and check

Use Node 24 LTS and npm. From this folder:

```powershell
npm install
npm run dev -- --host 127.0.0.1 --port 5176
npm run build
npm run lint
npm test
```

Build includes TypeScript project checks. Vitest uses one thread worker because
fork workers timed out in the development environment. Fonts are served locally
from public/fonts with their SIL OFL licence.

## Historical prototype routes and boundaries — October 2026

The remainder of this section documents the retired design preview. It does not
describe current product routes or connected services; use the current guide above.

| Route | Purpose |
| --- | --- |
| / | Citizen-first role selection |
| /citizen/login | Local phone/code preview |
| /volunteer/login | Same phone/code preview with Volunteer accent |
| /citizen/home | Home, Request rescue action, honest data placeholders |
| /citizen/sos | Documented SOS fields and local validation |
| /citizen/request | In-memory request summary; not backend receipt |
| /volunteer/apply | Fictional profile and document filename selection |
| /volunteer/home | Restricted or approved-example Volunteer Home |

Map, account and Volunteer mission-operation destinations explain that they are
not implemented. Unknown routes have a recovery action.

## Demo boundaries

### Local phone authentication test

With the Firebase CLI installed, run from the repository root:

```powershell
firebase emulators:start --only auth --project demo-rescuflow
```

In another terminal, run `npm run dev` from `user-web`, then open
`http://127.0.0.1:5173/dev/phone-auth`. Use a fictional international number,
such as `+16505553434`. Read the generated verification code from the emulator
terminal or `http://127.0.0.1:4000/auth`. Test an incorrect code, a correct code,
refresh, requesting a new code, and signing out.

This development-only route uses a separate Firebase app connected exclusively
to the local `demo-rescuflow` Authentication emulator. It sends no SMS and never
falls back to live authentication. Console-configured test numbers/codes do not
apply to the emulator. Accounts are local and reset when the emulator restarts.
It does not create a product role session, profile, approval or mission access.
The emulator does not affect the live Google login routes.
The test route and its Firebase code are excluded from production builds.
Real SMS, reCAPTCHA and deployed-domain behaviour remain unverified.

The product preview routes have no connected backend. No real SMS verification,
account creation, uploads, SOS persistence, approval, Volunteer ID generation,
mission acceptance, priority scoring, maps, geolocation, notifications or live
flood/weather data exists.

Use fictional information. Phone entry accepts a plausible Malaysian number;
no request leaves the browser. Code 123456 is a development example only, not
a production OTP length/policy. Wrong codes show an explicit demo error.

Completing the phone preview creates only an in-memory role session. Direct
post-auth URLs require that preview, and refresh clears it. DemoAccess is a
navigation demonstration, not a security boundary.

Volunteer application filenames are shown without reading/uploading content.
The pending preview does not create an application. A labelled scenario selector
shows pending, approved and rejected examples; it does not grant actual approval.
Only the approved example displays illustrative missions; none can be claimed.

SOS preview state is local to App and is not a database schema. Urgency is the
user's reported assessment, not a calculated priority. No location is captured.
The result distinguishes future receipt, processing/admin review and volunteer
acceptance, and explicitly says none took place. Refresh loses the preview.

## Structure

- src/App.tsx: routes and the small amount of in-memory demo state.
- src/features/auth: role selection and shared phone UI.
- src/features/citizen: Home, SOS form and request preview.
- src/features/volunteer: application and approval-dependent Home examples.
- src/shared: Page, navigation, demo notice/access and unavailable destination.
- src/index.css: approved tokens, typography and responsive component treatment.
- src/test/setup.ts: UI test cleanup and browser-test setup.

Automated tests cover role routing, unknown/direct routes, phone/code validation,
local SOS validation and pending/rejected mission restrictions. Browser phone
viewport checks supplement them; real mobile device testing remains necessary
before production. Semantic error/border colours are implementation tokens,
not final priority categories. Historical ../mobile is untouched.
