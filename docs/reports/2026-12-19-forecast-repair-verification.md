# Forecast repair deployed and verified — 19 December 2026

## Changes on main
The verified forecast diagnostics and one-expression cache trigger correction are
on local main (ae88976, e64e5f3, 9748f4e, e82b428). The migration was renumbered
before application because hosted 202612190001 already belongs to the separately
approved monitoring_dataset_cooldowns release. No existing migration was reused.

## Hosted activation
- location-forecast diagnostics deployed as version10; no other Edge function,
  Firebase website, AI worker, secret, schedule or notification threshold deployed.
- Applied only 202612190002_forecast_cache_trigger_column atomically from committed
  source and recorded exact SQL in migration history.
- Transaction verified every other public routine source was unchanged and all
  routine owner/ACL/security/search_path metadata remained identical. Existing
  migration history including monitoring_dataset_cooldowns was preserved.
- Existing trigger now calls queue_rain_forecast_events(NEW.area_name). No direct
  edits to forecast payloads, cooldown reset or fabricated data were used.

## Actual verification
- Normal public reads for Subang Jaya, Klang, Petaling Jaya and Kuala Lumpur each
  returned HTTP200, stale=false, current conditions, 24 hourly and seven daily
  entries. Successful fetchedAt values were1797671704081/4093/4092/4093.
- Shah Alam also returned a fresh complete forecast after the repair.
- Scoped forecast logs after2026-12-19T09:15Z contained zero refresh failures.
- Audit of17 application triggers found no remaining NEW/OLD references to their
  renamed table columns.
- Deployed Home at375px loaded its actual hourly forecast and current-weather
  scene after reload; no horizontal overflow. Some unrelated monitoring reads
  were aborted/unavailable in this browser run; fresh station-source availability
  and physical-device notification/GPS acceptance are not claimed by this check.
- Both web production builds passed from clean committed source. Existing bundle
  warnings remain; build-time water snapshot retrieval was unavailable and the
  previous local snapshot was retained by the existing plugin.
- Offline CI baseline passed:121 web tests,12 Admin tests,33 sender/worker tests,
 302 Python AI tests. Existing Starlette/httpx deprecation warning remains.
- Additional focused checks:28 Admin capture tests,2 bounded-diagnostic tests and
  local PostgreSQL trigger regression passed. The trigger regression reproduces
  SQLSTATE42703 before the fix, then verifies persistence, downstream town,
  repeated saves, warning branch and unchanged function security attributes.

## Preservation and remaining boundaries
Original32 modified tracked source files were left untouched and excluded from
this deployment. No paid AI call, SOS submission, monitoring publication or push
transport test was initiated. The existing genuine rainfall preview remains a
separate Admin Publish action and may need re-preparing after expiry.

Origin main contains the separately approved monitoring commit80cb24c; that hosted
release and migration remain intact. No Git push was performed in this increment.
This report records the checked errors and flows, not a claim that every possible
UI state or physical iPhone background delivery has been tested.
