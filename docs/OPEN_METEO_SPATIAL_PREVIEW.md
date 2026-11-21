# Malaysia spatial rainfall feasibility preview — 21 November 2026

This is an isolated experiment, not an integrated Citizen/Volunteer feature.

The original standalone preview remains available. Its approved behaviour is now
integrated locally into both Maps; see [integration test cases and data flow](RAIN_FORECAST_MAP_TEST_CASES.md)
for current implementation and verification. Historical preview measurements below
are not a production quota or per-user transfer guarantee.

## Open and inspect

With the existing user-web Vite server running, open
http://localhost:5173/rain-spatial-preview.html.

1. The map starts with both halves of Malaysia visible. Pan and zoom normally;
   the owner removed the Malaysia/Peninsular/Sabah/Sarawak picker on 21 November.
   Forecasts continue across nearby seas and neighbouring countries.
2. Play advances at four-second intervals after pending tiles finish. The slider selects the next 12 hourly
   periods. Labels use Asia/Kuala_Lumpur for all regions.
3. Tap the map for a value sampled from the spatial renderer's loaded data.
4. Source run time, source modification time, spatial HTTP request count,
   downloaded response bytes, rendered tile count and failures appear below.

## Data and rendering

- Public origin: https://openmeteo.s3.amazonaws.com/data_spatial/ecmwf_ifs/latest.json
- Read one completed model run's `.om` files with the official
  `@openmeteo/weather-map-layer` renderer, pinned to version 0.3.2 on UNPKG.
- Google Maps canvas MapType adapter displays the generated ImageBitmaps.
  The ordinary application Maps loader/key is reused, without changing it.
- Data reads follow the settled viewport with two degrees of padding. The former
  [98°E, 0°N, 120°E, 8°N] rendering clip caused a visible rectangular cutoff and
  was removed. Forecasts now continue beyond the visible map instead of fading
  genuine rainfall or implying the area outside the rectangle is dry.
  Duplicate idle events do not reload the same view; minimum zoom is 4.
- Linear interpolation and colour blending remove the earlier 22 km display
  squares. ECMWF's underlying nominal ~9 km resolution does not improve.
- Precipitation is an hourly rate in mm/h. Only frames with a previous valid
  time exactly one hour earlier are selected; `delta_time_hours=1` is explicit.
  Over a one-hour period, a rate of 1 mm/h corresponds to 1 mm of rain.
- No fallback sample data, database writes, scheduled fetches, app-route changes,
  new API keys or package/dependency changes. Playback reads files on demand.
- CDN module and worker/WASM assets remain external preview dependencies.

## Verified browser evidence

The initial fixed-envelope measurements below are historical. The picker/edge
cleanup on 21 November loaded the visible forecast with 20 spatial HTTP requests
and approximately 1.13 MiB of response bodies in the observed session, with zero
recorded request/tile failures. Wide views can use more data than the old crop.

Chrome rendered smooth tiles on the existing Google Map. First nationwide
frame: 11 spatial HTTP requests, 0.57 MiB of response bodies and four rendered
tiles, with no request/tile failures. Panning the same frame to Sabah and Sarawak
reused the loaded data without additional spatial HTTP requests.

The playback session reached 114 spatial HTTP requests, 6.13 MiB of response
bodies and 84 rendered tiles with zero recorded request/tile failures. Automatic
playback advanced to subsequent hours and changed the selected point value.
These totals include region navigation and playback, not a controlled per-user
or exactly-one-loop benchmark. Slow reads now hold the frame until tiles finish.

At the 21 November 03:00 MYT frame, point inspection returned:

| Region | Inspected coordinate | Interpolated rainfall |
| --- | --- | --- |
| Peninsular | 4.020, 101.993 | 0.00 mm/h |
| Sabah | 5.760, 117.346 | 0.29 mm/h |
| Sarawak | 3.017, 112.543 | 0.86 mm/h |

Model run: 20 November 20:00 MYT; source modification: 21 November 02:29 MYT.
These are forecast values, not measured observations or official warnings.
Browser tests do not establish phone performance or forecast accuracy.
TypeScript build checking and focused lint passed. Final browser console check
recorded no errors. Preview screenshots were saved for Malaysia, Sabah and Sarawak.

## Quotas and readiness

- Normal Open-Meteo Forecast API free limits: 600 calls/minute, 5,000/hour,
  10,000/day and 300,000/month; noncommercial use. These are documented API
  limits, not a confirmed allowance for spatial S3 byte-range requests.
- The public spatial origin worked without a key or subscription in this test.
  No numerical spatial request/transfer quota or production service guarantee
  was found. Public access does not establish unlimited free production use.
- The separate `data-spatial.open-meteo.com` demo endpoint is documented as
  accepting localhost/Open-Meteo referrers only. This preview uses the documented
  public S3 origin and does not spoof referrers.
- Counts above cover S3 HTTP requests and downloaded response bodies; exclude
  request headers, Google Maps, renderer JS, worker and WASM assets. Measurements
  vary by frame, viewport, caches and model run; not a promised per-user budget.
- Renderer is explicitly experimental and GPL-2.0. Its source/distribution
  obligations and deployment access/cost need resolving before app integration.
- Data attribution is retained. Google Maps usage remains subject to the existing
  project's separate pricing and quotas. No purchase or subscription was made.

## Primary references

- https://github.com/open-meteo/weather-map-layer
- https://github.com/open-meteo/maps#data-endpoint
- https://open-meteo.com/en/pricing
- https://open-meteo.com/en/terms
- https://open-meteo.com/en/licence
