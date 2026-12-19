# Forecast cache trigger correction — 19 December 2026

## Confirmed root cause
Owner-authorised deployment of location-forecast diagnostics only completed
(version10). Bounded hosted logs identify database_http400 for scheduled towns
and a normal Shah Alam request. The existing refresh_local_weather_cache trigger
still evaluates NEW.area although location_forecast_cache.area was renamed to
area_name. This aborts the cache save, leaving the old forecast in place.

## Prepared correction, NOT applied
202612190001_forecast_cache_trigger_column.sql changes only
queue_rain_forecast_events(new.area) to queue_rain_forecast_events(new.area_name)
in the existing trigger function. It requires the exact inspected source hash
2c0bcebfc33763d6da493d5c9ac3a731 and renamed column before changing anything.
CREATE OR REPLACE retains the owner and ACL; the existing definition supplies
its SECURITY DEFINER and empty search_path. No table, stored value, warning
branch, notification threshold, provider, schedule or permission is replaced.

## Verification
Disposable PostgreSQL reproduced SQLSTATE42703 before the correction and saved
fresh forecast/current JSON after it. Correct downstream town, repeated saves,
warning branch and unchanged owner/ACL/security metadata passed. The test uses
the historical trigger body with line endings normalized to deployed LF and
controlled downstream sinks; it is not a hosted notification delivery test.
An initial whole-history fixture was blocked by an unrelated existing routine
hash guard, so no claim of whole-database regression success is made.

## Deployment boundary
Only location-forecast diagnostics deployed. Migration remains local and requires
explicit owner approval under the requested function-only deployment scope.
Forecast is not marked fixed until the migration is applied and normal hosted
refresh returns fresh current conditions with full horizons. No paid AI call,
website deployment, source publication, or unrelated function/schema change.

## Migration version correction
Hosted version202612190001 already belongs to monitoring_dataset_cooldowns.
The guard rejected the initial attempt before any write. The forecast-only
correction is now version202612190002; the existing migration is preserved.
