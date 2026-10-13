# Citizen Map configuration

CitizenMap is one Flood/Cases experience. `citizenMapData.ts` contains local fixtures: approximate area positions, flood/weather polygons, shelters, distances and cases. These are not official observations, geolocation, priority calculations or real rescue records.

Without local configuration the map uses `citizen-map-base.svg`, with interactive domain markers and overlays. It does not fetch Google tiles or browser GPS.

To enable the Google basemap, create `user-web/.env.local` from `.env.example` and provide:

- `VITE_GOOGLE_MAPS_API_KEY`: a browser key for a billing-enabled Google Cloud project with Maps JavaScript API enabled.
- `VITE_GOOGLE_MAPS_MAP_ID`: a JavaScript map ID from that project, required by Advanced Markers.

Restrict the key to Maps JavaScript API and the exact allowed website origins/referrers, including the actual localhost development URL. These are browser-visible configuration values, not privileged server credentials. Do not commit them. Restart Vite after changing the file.

The official loader imports `maps` and `marker`. A configured basemap supports Google panning/zooming and Advanced Markers; the same local coordinates/polygons are rendered through the Google API. Recenter uses the local Citizen coordinate, not browser geolocation. Failure to load retains the local visual and offers a retry. Do not treat this as offline functionality.

Google loading/authorisation, billing, key restrictions and real-device behaviour need verification once valid configuration is supplied. Domain data, public-case privacy, shelter availability/distances and real approval/source freshness still need trusted services.

References: [Google Maps loading](https://developers.google.com/maps/documentation/javascript/load-maps-js-api), [Advanced Markers setup](https://developers.google.com/maps/documentation/javascript/advanced-markers/start).
