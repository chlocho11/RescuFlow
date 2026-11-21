# Shared town selection

21 November 2026. Manual selection and foreground current-location selection
use one reactive saved town for Citizen and Volunteer awareness pages.

## Where to check

1. Home → location selector → choose a town. Home's header, hourly/daily forecast,
   official warnings, nearby updates and preview map use the new selected town.
2. Open Map from bottom navigation: it defaults to the saved town. Map's Use my
   location and Home's Use current location share the same supported-town resolver.
3. Open Alerts from bottom navigation: weather warnings and rain advisories use
   that town. Enabled Citizen weather push preferences synchronize to the server.
4. Open a nearby area's warning: its URL is a browsing view, labelled separately.
   This does not save another town or change weather notification preferences.
5. Return Home or reopen the browser: the explicit selection remains saved.

## Data and safety rules

- Only the town name persists in browser storage. The saved-selection event
  updates mounted consumers immediately and follows changes from another tab.
- GPS is requested only after the button click, not on mount or continuously.
  Require finite coordinates, accuracy no worse than 2 km and a reading no older
  than two minutes. Invalid, denied, timed-out or unsupported positions retain
  the previous selection and show a manual-selection alternative.
- One existing Google reverse-geocoding request matches structured MY country,
  Selangor/KL state and an explicit supported locality. No nearest-town guessing.
  Ambiguous results and towns over 25 km from their verified coordinate are rejected.
  Uses existing Maps browser configuration; Geocoding must be enabled. Requests
  count against the existing Google Maps account usage, not a new free service.
- Pending GPS/lookup responses cannot overwrite a newer manual selection, even
  reselecting the same town. Leaving the picker/map cancels application of results.
- Exact GPS map centre is transient memory only. Default awareness uses selected
  town coordinates. The approved national rain-forecast layer retains its
  Malaysia-wide overview; it is separate from the town's hourly forecast.
- Weather push sync retries when connected. A local selection does not falsely
  claim that an offline server preference update succeeded. No new permissions
  are requested merely by changing a manual town or browsing another warning.
- SOS submission, confirmed rescue locations, private uploads, owned request
  tracking and SOS notifications are unchanged. Town selection is awareness context.

## Verification

- Resolver: 12 controlled tests passed for supported matches, country/state,
  unknown/ambiguous locality, stale/inaccurate/future readings, denial, timeout,
  cancellation and late results.
- Map: 7 new location tests and 16 existing map tests passed. Saved default,
  read-only deep links, manual/GPS selection, exact transient centre, stale record
  clearing, same-town/manual wins and unmount cancellation covered.
- Shared store, Header, notification scope and Citizen Home checks passed.
- Forecast, Alerts, weather notice acknowledgement and three existing SOS location
  tests passed. Browsing PJ does not acknowledge a selected Klang warning.
- Production build and focused lint passed; existing large-bundle advisory remains.
- Live Chrome: selected Petaling Jaya manually from saved Klang. Real Home
  forecast, default Alerts and Google map moved to PJ. Hosted weather preference
  read-back showed Petaling Jaya. No fake readings or SOS records were created.
- Live Home GPS attempt timed out. The picker showed the error and preserved PJ.
  Successful device GPS selection is verified with controlled browser/provider
  doubles; actual GPS success and physical-phone behaviour remain unverified.
- Local frontend increment only; existing hosted preference command/sender reused.
  No migration, sender deployment, recurring GPS, or new data schedule.

[Google Geocoding service](https://developers.google.com/maps/documentation/javascript/geocoding).

## Live provider diagnosis follow-up

- Owner then reported the generic town lookup unavailable message. A live retry
  returned Google REQUEST_DENIED, with console text explicitly stating that the
  Geocoding API was not activated on the API project. GPS itself had returned.
- Replaced the generic provider error with distinct denied/quota/no-results
  guidance. Logs contain only whitelisted provider status, never points or raw
  provider responses. Three new red-first tests added; 18 resolver/Header tests,
  production build and focused lint passed.
- Cloud console defaulted to DevFest2Workshop; searching RescuFlow in that current
  account returned no project. No Cloud configuration was changed on that project.
- Required owner setup: switch to the project owning the Maps key in .env.local,
  enable Geocoding API, then allow Geocoding API alongside Maps JavaScript API in
  that existing restricted key. Preserve website restrictions. No key disclosure
  or replacement needed. Any billing changes remain separately authorised.
- This blocked live success until the owner completed provider activation and
  key restrictions. The successful recheck below supersedes that pending status.

## Successful real current-location recheck

21 November 2026, after owner confirmed Maps JavaScript API and Geocoding API
were both enabled and allowed on the existing Maps key.

- Reloaded the current local app, opened Home's picker and clicked Use current
  location. Real device GPS plus Google reverse geocoding selected Klang from PJ.
  No mocked coordinates/provider response used in this live check.
- Home selector showed Klang; real hourly forecast identified Klang and had
  24 entries. Expanded daily forecast contained seven entries. Nearby radius
  label changed to 30 km from Klang town centre.
- Default Map opened at the verified Klang town coordinate. Exact device
  coordinates were not recorded in this evidence.
- Default Alerts showed Klang's active THUNDERSTORMS WARNING, issued 17:00 MYT,
  valid until 21:00 MYT, official cache checked at 18:00 MYT.
- Hosted weather notification preference read-back showed Klang on the enabled
  device, both after GPS selection and after navigating Map/Alerts. This proves
  targeting updated; no new physical Windows delivery or closed-tab test claimed.
- Returning Home retained Klang. Phone-width 375×812 check showed 24 hourly
  entries and no horizontal page overflow. Physical-phone acceptance still pending.
- No SOS action, new backend deployment, migration or schedule change performed.
