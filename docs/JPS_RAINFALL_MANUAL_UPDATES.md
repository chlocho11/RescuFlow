# Manual JPS rainfall updates

The owner approved all 306 listed rainfall entries: 243 in Selangor and 63 in
the JPS Kuala Lumpur listing. This is measured rainfall reported by JPS, separate
from Open-Meteo forecast probability and official flood warnings.

## Update once

From the repository root:

```powershell
node scripts/jps-rainfall-manual.mjs
```

Then reload Citizen or Volunteer Map and select Rainfall. The command makes two
public table requests, one for each region, with a 20-second timeout and no
retries. It does not create a schedule, import into Supabase, or deploy anything.
Hosted viewing requires a separately authorised build/deployment after updating
the local file. No credentials are needed.

Output: `user-web/public/data/jps-rainfall.json`. Atomic temporary-file replacement
prevents the browser reading a partially written result. The catalogue lives in
`user-web/src/components/maps/jpsRainfallStations.json` and is derived from the
[read-only inventory](JPS_Rainfall_Inventory_2026-11-20.md). It retains F2 entries,
blank gauge IDs, official map coordinates, and original names. Region-qualified
history keys provide identity; names that resemble each other are not merged.

## Field meanings and validation

- Use the official English table's **Total 1 Hour (Now)** cell, not the adjacent
  rainfall-from-midnight or previous-day columns.
- `oneHourMm` is the JPS-reported one-hour total in millimetres. Legitimate zero
  is retained. Negative, missing, malformed, or non-finite values become null.
- `observedAt` preserves the table's actual Last Updated date/time in MYT, even
  when the timestamp is old. It is not replaced by retrieval time.
- `retrievedAt` records when the manual command fetched the regional table.
- Invalid/future times, missing or changed station identity, and source failures
  produce an unavailable entry. All 306 catalogue identities remain present.
- Header and cell-count validation rejects an unexpected table structure rather
  than assuming a new column is still an hourly total.
- The site uses malformed/missing table-row tags. The parser follows explicit
  numbered cell boundaries, validates the 13 documented cells, and rejects
  duplicate history keys rather than choosing an arbitrary reading.

No operational gauge-status guarantee is inferred from a numeric table value.
Retain observation dates so an old zero is not presented as a new measurement.

## Source checks — 20 November 2026

Latest manual collection at 21:59 MYT: 305 numeric reported totals and one
Unavailable entry, Empangan Semenyih U/S (F2), whose current table row identity
or observation timestamp could not be validated. All 306 catalogue locations
remain available. Browser verification showed Genting Peres (F2) 1.0 mm at
21:45 MYT. The earlier source comparisons below retain their own times.

A manual collection returned 306 numeric reported totals and no unavailable
entries. The official rainfall graph sources were checked separately for:

| Station | Table observation MYT | Official table one-hour total | Graph cross-check |
| --- | --- | ---: | --- |
| Pekan Meru | 20 Nov 16:00 | 26.0 mm | Four 15-minute clean increments in the preceding hour sum to 26.0 mm |
| Genting Peres (F2) | 20 Nov 16:00 | 0.0 mm | Twelve five-minute clean increments are zero |
| Pekan Banting (F2) | 20 Nov 04:30 | 0.0 mm | Older history ends at 04:30; two half-hour increments are zero |
| Jave Setia (F2) | 20 Nov 16:00 | 0.0 mm | History contains 0.5 mm at 15:05, otherwise zero in the preceding hour; differs from table |

The Jave Setia discrepancy is unresolved. Preserve the official **reported**
table value and its provenance; do not silently replace it with a calculated
value or claim every hourly total was independently verified. The graph's
`chourly` field equals interval `clean` values in these samples and must not
be assumed to be a rolling hourly sum. This collector does not derive totals
from graph intervals.

The [retained sample rows](JPS_Rainfall_Sample_Check_2026-11-20.json) record the
exact `dt`/`clean` pairs extracted during this check. For Jave Setia, both the
table time and the latest graph row were 16:00 MYT; the graph cadence was five
minutes. The comparison window was (15:00, 16:00], so this was not a comparison
against a newer graph endpoint time. Three other tested windows are retained
alongside it. The evidence is a read-only comparison, not a replacement feed.

Official sources:

- [Selangor rainfall](https://publicinfobanjir.water.gov.my/hujan/data-hujan/?state=SEL&type=NEGERI&lang=en)
- [Kuala Lumpur rainfall](https://publicinfobanjir.water.gov.my/hujan/data-hujan/?state=WLH&type=NEGERI&lang=en)
- Public table path used by those pages: `/wp-content/themes/shapely/agency/searchresultrainfall.php`
  with state, district ALL, station ALL, loginStatus 0 and language 1.
- Graph source path exposed by the official station page:
  `/wp-content/themes/enlighten/query/getrainfalllast3dayslead.php?extra=&station=...`.

Supervisor agreement to a presentation approach is not a JPS reuse licence.
Existing reuse/recurring-access checks remain separate. Do not bypass access
controls or enable recurring retrieval through this command.

## Verify

```powershell
node --test scripts/jps-rainfall-manual.test.mjs
```

Tests cover the hourly-vs-midnight column, malformed row markup and header line
breaks, legitimate zero, missing/negative values, invalid/future dates, retained
older timestamps, station identity, partial-region failures, duplicate keys, and
all 306 catalogue entries. They do not establish source availability or accuracy.
