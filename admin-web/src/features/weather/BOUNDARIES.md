# Warning map boundaries

`metDistrictBoundaries.json` contains the Selangor district and Kuala Lumpur
features from the [DOSM administrative district GeoJSON](https://github.com/dosm-malaysia/data-open/blob/main/datasets/geodata/administrative_2_district.geojson),
retrieved 21 December 2026 under the [DOSM Open Data License](https://github.com/dosm-malaysia/data-open/blob/main/LICENSE.md).
The source file SHA-256 was `3edb1022b2de371bba6b7afb9802b6fc6d747c86dbcc40abf2374a9134f3c561`.
Names Ulu Langat and Ulu Selangor were normalized to Hulu Langat and Hulu
Selangor, and W.P. Kuala Lumpur to Kuala Lumpur, to match the warning parser.

These are administrative boundaries, not weather warning polygons. Shading
indicates districts named in the current MET Malaysia warning; it does not
represent the exact extent of rainfall or flooding.
