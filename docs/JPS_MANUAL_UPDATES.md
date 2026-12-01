# Manual Selangor JPS water-level update

## Current presentation snapshot — 1 December 2026

Water was manually refreshed at 08:41 MYT (66/67 numeric values). Per owner selection, the rainfall file uses **historical 30 November area peaks**: Klang 09:20 / 2.0 mm and Subang-area 07:15 / 44.0 mm. These are different periods, clearly dated; they are not current rainfall. [Verified selection and whole-app status](reports/2026-12-01-jps-refresh.md).

`node scripts/jps-rainfall-historical.mjs 2026-11-30` performs one sequential public-history collection into ignored operator results. It does not publish to the app or create a schedule. The exported `peakRainSnapshot` and `areaPeakRainSnapshot` select explicit scopes from those collected histories without another source request. The current published file records the chosen periods and peak identities in `historicalSnapshot`. The source's history window is limited; arbitrary past dates are not guaranteed available. `node --test scripts/jps-rainfall-historical.test.mjs` verifies selection behavior.

Running the normal `node scripts/jps-rainfall-manual.mjs` command replaces this historical presentation with the source's latest one-hour snapshot. Keep actual observation times and synchronise any separately hosted copy only within its approved deployment scope.

## Scope

The owner approved manually retrieved numeric water levels for the 67 verified
Selangor JPS stations. Screenshots are not displayed. This command performs one
retrieval and saves a local public-safe data file; it does not create a schedule,
write to hosted Supabase, or retrieve rainfall or official flood warnings.

The owner reported supervisor agreement to this presentation approach. That is
not a JPS licence or evidence of permission for recurring retrieval. Existing JPS
reuse/recurring-access clearance remains separate. Do not bypass access controls.

## Update before viewing

From the repository root in PowerShell:

```powershell
node scripts/jps-selangor-manual.mjs
```

This makes one sequential request per verified station with a 250 ms pause and a
15-second timeout per request. Requests use the same public cleaned-history
endpoint checked in the earlier Klang pilot. If JPS denies access or returns an
unrecognised station, its reading becomes unavailable. There are no retries.

The command writes all 67 station results to
`user-web/public/data/jps-water-levels.json` only after collection finishes, using
a temporary file followed by a rename to avoid a partially written data file.
Reload Citizen Map after the command completes. A production build copies the
saved file; updating a hosted presentation requires a separately authorised build
and deployment. No secret key is needed in this file or script.

## Meaning of the data

Correction on 20 November: the initial collector reported 4 values and 63 missing
because it selected the latest timestamp slot even when it was a JPS placeholder.
After selecting the latest valid cleaned measurement, the 15:55 MYT manual run
returned 67/67 readings, observed between 15:15 and 15:45 MYT. The earlier count
did not mean 63 stations lacked usable readings.

- `observedAt` is JPS's observation time in Malaysia time, not the retrieval time.
- `retrievedAt` records when this command requested that station.
- Select the newest nonfuture history row containing a valid cleaned measurement.
  JPS fills later time slots with `-9999` placeholders before measurements arrive.
  These do not erase the last actual observation. Retain the selected measurement's
  own date/time, even if it is older than other stations or the retrieval time.
- The `clean` value is used; `-9999`, malformed values, and source failures become
  `null`. Legitimate zero and negative station-datum levels remain valid.
- Show Unavailable only if no usable measurement exists in the returned history,
  or source retrieval/validation fails. Never stamp an older measurement with the
  newest placeholder time or the current retrieval time.
- Verified ordered `alert`, `warning`, and `danger` values from JPS `info` become
  metre thresholds. Missing/unordered thresholds remain `null`; no colour should
  imply a verified condition without appropriate current data and thresholds.
- Gauge IDs are metadata. Two entries in the verified source list share gauge ID
  `3115404`, so the distinct JPS `historyKey` identifies each station.
- Levels describe the gauge's datum, not water depth at a home or a flood warning.

The catalogue in `user-web/src/components/maps/selangorJpsStations.json` is derived
from the district/name/history-ID CSV and JPS-coordinate verification in
`docs/Selangor_JPS_Water_Level_Verification_2026-11-10.md`. Reverify the catalogue
if JPS changes station identities or coordinates.

## Check

```powershell
node --test scripts/jps-selangor-manual.test.mjs
```

Tests cover missing/zero/negative values, invalid and future timestamps, source
identity mismatch, threshold ordering, partial failure, and all 67 catalogue
entries. They do not establish JPS reuse rights or uninterrupted availability.
