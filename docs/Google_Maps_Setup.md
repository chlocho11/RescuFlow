# Google Maps setup

The shared MapView now loads Google Maps through the installed JavaScript loader. Existing case, weather, station and shelter overlays remain synthetic. No real flood feed or flood extent polygon is connected.

1. In Google Cloud Console select the intended project. Check billing and enable **Maps JavaScript API**.
2. Create a browser API key. Restrict it to Maps JavaScript API and Website/HTTP referrers. For User Web, allow `http://127.0.0.1:5173/*` and `http://localhost:5173/*`. For Admin Web, allow `http://127.0.0.1:5174/*` and `http://localhost:5174/*`. Add only approved hosting domains. A working User Web map does not establish that Admin Web is allowed. Check the browser console for `RefererNotAllowedMapError` if Admin Live Ops cannot load.
3. Set `VITE_GOOGLE_MAPS_API_KEY` in `user-web/.env.local`. This browser key is public configuration; restrictions protect its use. Do not commit local configuration.
4. Optionally set `VITE_GOOGLE_MAPS_MAP_ID` to your JavaScript map ID. The development fallback is Google's `DEMO_MAP_ID`; use your own map ID for production.
5. Admin Web's Vite configuration reads the environment from `user-web`, so both apps use the same Maps configuration.
6. Restart Vite after configuration changes. Open Home and Map. Confirm provider tiles and attribution load, pan/zoom work, sample markers open their details, layer filters work, and the list remains usable.
7. Test location over localhost or HTTPS: allow/deny permission and verify map centring and accuracy text. No background tracking or location upload is implemented.
8. Test a missing/invalid key and blocked network. The map shows loading/failure information; use the existing item list. Configure Cloud quotas and budget alerts appropriate to the project.

Automated tests mock loader failures; they do not verify credentials, billing, actual map rendering or real-phone behaviour.

References: https://developers.google.com/maps/documentation/javascript/load-maps-js-api and https://developers.google.com/maps/documentation/javascript/get-api-key
