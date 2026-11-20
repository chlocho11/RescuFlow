# Manual JKM flood shelter updates

## Scope and viewing

The shared Citizen/Volunteer Shelters layer uses active **flood** PPS from the
public InfoBencanaJKM dashboard. Non-flood PPS are excluded before creating the
data file. Disaster type is retained only as a validation field; it need not be
displayed in the user interface.

View Citizen or Volunteer Map → Shelters / PPS. Map pins use JKM's public PPS
coordinates. A location being in a directory alone does not establish that it
is active; this importer uses the active PPS map and table together.

## Update once

From the repository root in PowerShell:

```powershell
node scripts/jkm-shelters-manual.mjs
```

Then reload the map. The command writes `user-web/public/data/jkm-shelters.json`
only after both Selangor and Kuala Lumpur responses have been validated. It makes
three public requests per region: the dashboard page, its active map, and its
active PPS table. Requests have a 25-second timeout and no automatic retries.
The map/table requests within a region are independent and run together.

This is a manual local file update. It does not import into Supabase, deploy the
app, or create a recurring retrieval schedule. A hosted presentation needs a
separately authorised build and deployment after its file is updated.

If a request or validation fails, the command exits unsuccessfully **before**
replacing the last successful data file. An outage must not be published as
zero active PPS. The existing source timestamp remains unchanged, so users can
see when that saved information was last updated by JKM. The browser does not
contact JKM directly or require JKM credentials.

## How the source is read

1. Read the public regional dashboard with the explicit flood filter (`b=1`).
   Selangor is `a=10`; Kuala Lumpur is `a=14`.
2. Extract the page's current state/disaster/season attributes and its reported
   update time. Season IDs are not hardcoded.
3. Read the public `api/pusat-buka.php` and
   `api/data-dashboard-table-pps.php` requests exposed by the dashboard script.
4. Keep map records whose disaster field is exactly Banjir after normalisation.
   Join them to the active table by PPS ID, state, district, and normalised name.
5. Require valid public coordinates and consistent active map/table/page counts.
   A changed or mismatched record fails the update instead of being plotted at
   a fabricated position.
6. Write only public facility information and aggregate occupancy counts. No
   resident names, IC numbers, household records, or demographic breakdowns are
   included.

The public dashboard sometimes represents an inactive region with map `[]` and
table `null`. This is accepted only when the dashboard explicitly reports zero
PPS; malformed responses for an active region are errors.

## Data fields

| Field | Meaning |
| --- | --- |
| `id`, `state` | Region-qualified source PPS identity |
| `name`, `district`, `mukim` | JKM facility and area labels |
| `lat`, `lng` | Public coordinates from JKM's active PPS map |
| `people`, `families` | Aggregate counts from the active PPS table; unknown values are null |
| `occupancyPercent` | The percentage shown in the table's Kapasiti field |
| `openedLabel` | Opening label as published, such as 18 Nov; missing year/time is not invented |
| `sourceUpdatedAt` | JKM's dashboard update time, interpreted in MYT; null when the source has none |
| `sourceUrl` | Official filtered regional dashboard |
| `disaster`, `active` | Validation fields fixed to Banjir / true after successful active-flood selection |
| Root `retrievedAt` | When this manual collection finished; separate from JKM's update time |

**Occupancy is not available beds.** Use the displayed percentage, not the
separate `kapasitiDouble` value used for the website's colouring. Percentages over
100 are retained if JKM reports them; they are not clamped or interpreted as a
guarantee of capacity, acceptance, route safety, or access.

## Verified retrieval — 20 November 2026

- Selangor: **13 active flood PPS**, source updated **23:28 MYT**.
- Kuala Lumpur: **zero active flood PPS**, confirmed by the dashboard zero count
  and its empty map/table responses. The page supplied no update timestamp.
- All 13 published PPS had matching IDs/area/name and valid coordinates.
- Example: SEKOLAH KEBANGSAAN SUNGAI BINJAI, Klang / Meru, opened 18 Nov,
  83 people, 22 families, and **10.38%** displayed occupancy.
- The earlier all-disaster map had 14 entries including one landslide PPS.
  That landslide PPS is deliberately absent from this flood-only file.

These observations establish the retrieved public data and importer checks,
not continued opening after the source timestamp or mobile-browser verification.
Public access does not by itself establish unrestricted reuse or recurring API
permission; no claim of provider authorisation is made by this manual importer.

## Verification command

```powershell
node --test scripts/jkm-shelters-manual.test.mjs
```

Six tests cover page parameters and dates, flood filtering, zeros, percentage
semantics, demographics exclusion, explicit empty regions, identity/coordinate
checks, duplicate rows, and preservation of the last successful file on failure.

Official dashboards:

- [Selangor flood PPS](https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1)
- [Kuala Lumpur flood PPS](https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=14&b=1)
