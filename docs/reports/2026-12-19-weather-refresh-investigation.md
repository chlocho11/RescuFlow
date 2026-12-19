# Hosted forecast and rainfall refresh investigation — 19 December 2026

## Confirmed observations
- Public hosted location-forecast GET for Klang/Subang Jaya returns HTTP200 with stale=true, old fetchedAt, no current conditions and a shrinking horizon. The normal refresh window does not replace the cached forecast.
- The public Open-Meteo response and the actual forecast parser both pass locally (25 hourly values, seven days, current conditions present).
- Deployed location-forecast index/provider and monitoring-admin entry/collector exactly match current committed source after the column rename.
- Hosted cache schema and claim function use the renamed fields correctly. Normal refresh leases advance and release without successful forecast replacement. Error reasons are currently swallowed and scoped hosted logs were empty. Provider throttling/timeout/format rejection remains unconfirmed; do not claim a specific cause yet.
- Signed-in Admin initially had a transient request timeout during access checks; retry entered the normal Monitoring screen.
- Actual Rainfall Refresh from source succeeded (HTTP200): draft 82e37f00-9eba-4456-aa23-15ae8a1ffb2f, received306, available302, unavailable4, retained5. This genuine source preview is left unpublished. No notification-triggering publish command was issued.

## Prepared local diagnostic increment
Bounded log event records only town, category and optional HTTP status. It never
logs exception text, bodies, credentials or reports. It covers provider, cache/lease,
network, timeout and validation failures; existing fallback/cooldown remains intact.
The rain-advisory test fixture was corrected to read the already-renamed
forecast_data PATCH field, without changing its assertions.

## Local verification
Two diagnostic tests and nine focused forecast/advisory tests passed. User web
production build passed (existing bundle-size warning; unavailable water snapshot
retained by existing build plugin). Earlier isolated-checkout missing-config and
missing-dependency failures were corrected using dummy test configuration and
existing dependency junctions. No hosted diagnostic deployment, new migration,
provider spending, push send or AI call was performed.

## Remaining
Owner approval is required to deploy only location-forecast with these diagnostics,
then inspect one normal refresh attempt and implement the grounded fix. Forecast
is not marked fixed. Rainfall source capture has actual signed-in browser evidence;
publication to shared readings remains a separate explicit Admin action.
