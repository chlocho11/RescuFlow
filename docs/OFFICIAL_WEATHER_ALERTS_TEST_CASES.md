# Official weather warnings in Citizen Alerts

Implemented and verified locally on 21 November 2026.

## Where to check

1. Citizen Home: select a town, then open Alerts.
2. The Official weather warnings section identifies the selected town/district.
3. An active matching MET warning shows its validity, issue time and source.
   Expand Read official warning to see the original provider text.
4. Change the selected town. Alerts replaces the previous area's warnings.
   A fresh feed without a match says no matching warnings; failures are unavailable.

Direct checks: http://localhost:5173/alerts?area=Subang%20Jaya and
http://localhost:5173/alerts?area=Kuala%20Lumpur.

## Data and trigger

- Reuses the public Supabase weather cache, populated by the existing weather
  refresh. No browser-to-MET requests, new schedule, migration or database writes.
- While Alerts is visible, checks the cache every minute and on returning to the
  tab. This is an in-app active warning card, not a stored unread event or web push.
- Requires a successful cache check less than 30 minutes old, an issued warning
  whose validity includes now, and an explicit matching district/territory.
- A standalone Selangor bullet covers all nine districts. District-restricted
  warnings stay restricted. Ambiguous area wording does not imply statewide coverage.
- Thunderstorm and continuous rain warnings only; marine warnings are excluded.
  These are official weather warnings, not flood inundation boundaries.
- Normalized provider text and canonical timestamps deduplicate identical records.
  Refresh replaces the list. Expired warnings and aged cache cards are removed
  without waiting for another successful fetch. Times display in MYT.

## Executed verification

| Case | Result |
| --- | --- |
| Matching Petaling/Klang/KL; nonmatching Kajang district | Automated pass |
| Explicit statewide bullet with old empty district array | Automated pass |
| Ambiguous wording and unrelated state names | Automated pass |
| Cache age >=30 minutes, future timestamps, expired validity | Automated pass |
| Missing/malformed dates and failed HTTP check | Automated pass |
| Equivalent timestamps/whitespace and repeated fetch | Automated pass; one card |
| Polling and expiry without request | Automated pass |
| Late previous-town response after changing district | Automated pass |
| Existing SOS cards alongside official warnings | Automated pass |
| Real hosted warning for Subang Jaya and Kuala Lumpur | Chrome pass |
| KL reload | Chrome pass; one warning card |
| 375 px screen | Chrome pass; no horizontal page overflow |
| Browser console errors during verification | None recorded |

28 tests passed across officialWeatherWarnings.test.ts,
OfficialWeatherWarnings.test.tsx, selangorWarnings.test.ts and Alerts.test.tsx.
Production build passed (existing large-chunk advisory). Focused lint and type
checks run. Test fixtures are labelled TEST ONLY and do not write hosted data.
Live source observation: THUNDERSTORMS WARNING, issued 21 Nov 14:30 MYT,
valid until 18:00 MYT; cached check 15:45 MYT. Original body explicitly named
Selangor and W.P. Kuala Lumpur. Existing SOS notifications remained visible.

## Deployment limits

Hosted weather-refresh parser deployed on 21 November 2026 with owner
approval. Ran the existing authenticated refresh once; no schedule changes.
The resulting cache timestamp was 2026-11-21T08:03:19.024Z (16:03 MYT).
Stored area assignments included all nine Selangor districts and Kuala Lumpur.
Chrome verified /alerts?area=Klang showed exactly one THUNDERSTORMS WARNING,
issued 14:30 MYT, valid until 18:00 MYT, checked 16:03 MYT. Expanded original
provider text explicitly named Selangor and W.P. Kuala Lumpur. Existing SOS
notifications remained visible. The existing */15 refresh job was active.
The frontend was verified on the real local app at localhost:5173; no frontend
hosting deployment was performed. No weather push or real-phone test claimed.
Sources: [data.gov.my weather API](https://developer.data.gov.my/realtime-api/weather),
[MET Malaysia](https://www.met.gov.my/).
