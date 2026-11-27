# Home and map redesign verification

## Home quick access and forecast

Citizen and Guest Home place current warnings, measured conditions and Quick access before the hourly forecast. Citizen Home reuses the current request to offer Track active SOS. Seven-day forecast expands in place. The reveal respects reduced motion.

Controlled local tests on 27 November 2026 passed for Citizen Home, LocationForecast and Volunteer Home (16 tests). They exercise unavailable data, the retained forecast, town changes and the seven-day disclosure. Physical phone checks are pending.

## Single map selector and station links

Water level, rainfall and shelters use the same selected layer for pins and rows. Recent, nearby station coverage defaults to 30 km and 30 minutes. All stations exposes older and missing readings. A selected water pin expands the sheet and selects the corresponding row. A row centres and emphasises its marker.

Controlled map, radar, station, shelter, forecast, Home and Volunteer preview checks passed (99 tests across 16 files). Manual JPS files provide timestamped observations. Live Google tile delivery and physical devices remain separate checks.

## Basemap feedback

Confirmed SDK authentication-failure handling with a controlled callback and late tile event. GoogleBasemap and shared Home regression checks passed (13 tests). On unavailable maps users can retry or inspect stations through the layer list.

## Volunteer case map

Located cases open from their pins. Reports without usable coordinates remain accessible in the list. Approved Volunteers can accept in the preview and reach their confirmed assignment. On a stale claim the preview explains that the case is unavailable and provides a return action. Priority is shown as unavailable when the trusted map response omits it.

Controlled VolunteerCasesMap checks passed (six tests), including pending, conflict, dismissal, pagination and polling.

## Shared observations and Volunteer dashboard

The measured cards reuse the nearby station feed, prefer a fresh reading within the selected town radius and identify the nearest retained reading as stale. Home links to Favourite places and lets a signed-in Citizen filter official warnings by a saved town. The hourly forecast uses a short cloud animation. The Volunteer dashboard puts active missions first, links waiting, ongoing and completed counts, and announces confirmed availability.

Local Citizen Home, Volunteer Home and LocationForecast tests passed (16 tests). The shared Home custom shortcut regression also passed. Physical phone checks remain pending.
