# Local weather display and nearby observations

21 November 2026. Selected town centre, not device GPS, anchors the 30 km radius.

## 30 km regional update increment

- Nearby updates combines fresh official weather warnings with station observations.
  Verified town centres within 30 km determine nearby district relevance; no precise
  MET warning boundary is inferred. The nearest covered town supplies the distance.
- Group identical bulletins once per district; list covered nearby towns, including
  Petaling Jaya when relevant from Klang. Sort the combined list by distance.
- Show nearest five updates. View all expands every matching row inline; Show
  nearest five collapses it again. Both remain in the shared app frame.
- Notifications follow the town explicitly saved in the location picker. Visiting
  another town's warning URL does not change in-app or browser push subscriptions.
- No new provider, database write, backend deployment or schedule for this increment.
- 23 focused nearby/cache tests passed. Additional notification-scope/client tests
  verify that reading a PJ warning leaves saved Klang notifications unchanged.
- Live Chrome: Klang preview showed five rows; View all expanded to seven district
  groups, then collapsed to five. Petaling row named Shah Alam, Subang Jaya and PJ.
  MET cache checked 17:00 MYT, bulletin valid until 18:00 MYT. No fresh JPS readings
  were presented. At 375 px, list width was 320 px with no horizontal page overflow.
- Production build and focused lint passed; existing large-bundle advisory remains.

## Viewing guide

### Live navigation recheck — 21 November, after 17:15 MYT

- Hosted preference before navigation: one enabled weather device, area Klang.
- The latest MET bulletin changed at 17:00, cached at 17:15:04 MYT. It names
  Klang, Kuala Selangor, Sabak Bernam, Kuala Langat and Sepang; no Petaling/PJ.
  The real nearby list therefore had four groups, and View all was correctly absent.
- At 375×812, opened the Sepang group from Nearby updates. Alerts showed Bandar
  Bukit Puchong 2 / Sepang, valid until 21:00 MYT. No horizontal overflow.
  Returning Home still displayed Klang; hosted preference remained Klang.
- Opened PJ Alerts directly to exercise a full reload. It correctly showed no
  matching warnings in the latest cached feed; hosted preference stayed Klang.
  No obsolete PJ bulletin was inserted.
- Six controlled checks reran successfully (NearbyTownReadings and
  WeatherNoticeScope), including PJ URL preserving Klang and expansion from
  five to eight combined rows and back. This is distinct from live-browser evidence.
- Current live PJ click and live expanded list could not be repeated because the
  current official feed has no PJ entry and only four nearby groups. Earlier live
  five-to-seven expansion evidence above remains historical, not a current-feed claim.
- Browser phone-width testing only; no physical phone test, provider sends,
  manual JPS scrape, application code change or deployment in this recheck.

1. Citizen Home: choose Klang. Below the forecast, the official warning shows
   area, provider conditions, validity, issue time and checked time.
2. Read official warning expands the full original national bulletin. Other
   states do not fill the default card. Alerts uses the same structured card.
3. Nearby updates below the map lists fresh official weather warnings and JPS
   observations within 30 km of the selected town centre. View all appears when
   more than five updates match. All alerts preserves the selected town.
4. Station rows link to their map records. They show source observation time,
   measured value and distance. Observations are not official MET warnings.

## Rules

- Existing warning freshness, validity and duplicate checks remain in force.
- Conditions are extracted only from the provider's opening conditions clause;
  unfamiliar wording points to the original bulletin rather than inventing hazards.
- Nearby distance uses Haversine from the verified town coordinates.
- Exclude missing, future, sample and observations at least 30 minutes old.
- Show elevated river conditions using existing station thresholds, and measured
  one-hour rainfall above zero without describing rainfall as an official warning.
- Show nearest five matching stations and the total. Distinguish source failure,
  empty fresh observations and no fresh readings. Never imply safe conditions.
- Visible checks every minute and exact expiry timers remove old readings.
- JPS remains the approved manual data integration: reading local files does not
  scrape JPS or make the saved observations newer.

## Evidence

- 23 focused tests passed: CitizenHome, OfficialWeatherWarnings,
  NearbyTownReadings, nearbyTownReadings, weatherWarningSummary, LocationForecast.
- Tests cover town changes, cancellation, partial source failures, exact freshness
  boundaries, distance limits, missing values and provider-summary fallback.
- Chrome: real Klang MET warning displayed locally with only Klang and conditions
  in default card, valid until 18:00 MYT. Real Google basemap and forecast loaded.
- The manual JPS files had no fresh matching readings; the UI correctly displayed
  that state. A live populated nearby list is not claimed. Controlled tests cover it.
- Production build and focused lint are recorded with the implementation commit.
  Real-phone checks remain pending.
