# JPS rainfall inventory — Selangor and Kuala Lumpur

Read-only source check on 20 November 2026. Inventory compiled at 16:08 MYT.
No app integration, database import, deployment, or schedule was performed.

## Results

| JPS listing | Entries | Reported one-hour total present | Matched official map point | Blank gauge ID |
| --- | ---: | ---: | ---: | ---: |
| Selangor (SEL) | 243 | 243 | 243 | 84 |
| Kuala Lumpur (WLH) | 63 | 63 | 63 | 0 |
| Total | 306 | 306 | 306 | 84 |

These are source listing entries, not a verified count of distinct physical
installations. Selangor includes 109 names containing `(F2)`; WLH includes 46.
Do not automatically merge F2 and non-F2 stations because their names look alike.

### Selangor by district

| District | Entries |
| --- | ---: |
| Gombak | 32 |
| Hulu Langat | 39 |
| Hulu Selangor | 26 |
| Klang | 22 |
| Kuala Langat | 19 |
| Kuala Selangor | 26 |
| Petaling | 38 |
| Sabak Bernam | 19 |
| Sepang | 22 |

### Kuala Lumpur listing by JPS district

| District label retained from JPS | Entries |
| --- | ---: |
| Bentong (WPKL) | 1 |
| Gombak (WPKL) | 5 |
| Hulu Langat (WPKL) | 2 |
| Kuala Lumpur | 55 |

The WLH listing includes catchment district labels outside the simple city name.
It must not be relabelled as 63 stations independently verified within KL city limits.

## Reported rainfall and freshness

- The English table explicitly identifies the final column as **Total 1 Hour (Now)**.
  The adjacent column is rainfall from midnight and must not be substituted.
- Selangor: 233 reported zeros and 10 positive one-hour totals. Kuala Lumpur: 63
  reported zeros. Zero is a valid reported value, not a missing-value marker.
- Selangor table timestamps range from 19 November 19:00 to 20 November 16:00 MYT.
  WLH timestamps range from 20 November 15:30 to 16:01 MYT.
- At compilation, five Selangor entries had timestamps more than one hour old:
  Pekan Banting (F2), Giat Mara Banting (F2), Empangan Semenyih U/S (F2),
  P/A Sg. Nipah, and Telok Gong. All WLH timestamps were within an hour.
- Example reported totals: Pekan Meru 26.0 mm at 16:00 MYT; Jln. Benteng Kapar
  2.5 mm at 15:45 MYT; Kg. Perepat, Kapar 1.0 mm at 16:00 MYT.

These values were extracted from the official listing table. Every station's
hourly total has **not** yet been independently compared with its station history,
nor has gauge operational status been established for all entries. A displayed
zero on an old timestamp must not be treated as current proof of no rain.

## Identity and coordinate checks

- Join the rainfall graph's `stationid` to the official map's history key/alias,
  constrained by JPS state and district. All 306 entries produced one matching
  rainfall-capable map point with finite coordinates.
- Coordinates are official JPS map coordinates, not independent survey checks.
- Both the table name and the map name are retained in the inventory because map
  names often add a river prefix or have spelling differences.
- Key-only matching is insufficient: `KGRANTAUPANJANG` also occurs as an alias
  on a Terengganu record. State and district prevent that incorrect match.
- Preserve blank gauge IDs. Use a region-qualified history key for inventory
  identity, rather than generating an official-looking gauge ID.

## Files to review

- [Complete CSV](JPS_Rainfall_Station_Inventory_2026-11-20.csv): 306 entries with
  names, district, gauge ID, history key, map name, coordinates, reported hourly
  total, actual table timestamp, station source URL, and inventory check time.
- [Structured inventory](JPS_Rainfall_Station_Inventory_2026-11-20.json): the same
  entries plus district and data-quality summaries.

## Recommended next increment

Retain all source entries in the catalogue. Before integrating, compare the
one-hour field against selected station histories, including positive, zero,
old, and F2/non-F2 cases; resolve co-located entries without assuming duplicates.
Show nearby stations by default, filter by district, and cluster overlapping map
pins. Keep measured millimetres separate from forecast rain probability and
official flood warnings. Manual retrieval only; no recurring access is authorised
by this inventory. Source reuse clearance remains separate from supervisor agreement.

## Official sources

- [Selangor rainfall listing](https://publicinfobanjir.water.gov.my/hujan/data-hujan/?state=SEL&type=NEGERI&lang=en)
- [Kuala Lumpur rainfall listing](https://publicinfobanjir.water.gov.my/hujan/data-hujan/?state=WLH&type=NEGERI&lang=en)
- The listing's public table requests use `/wp-content/themes/shapely/agency/searchresultrainfall.php`
  with the page's state, district ALL, station ALL, loginStatus 0, and language 1.
- [Official JPS map points](https://publicinfobanjir.water.gov.my/wp-content/themes/enlighten/data/latestreadingstrendabc.json)
