# Local weather display and nearby observations

21 November 2026. Selected town centre, not device GPS, anchors the 10 km radius.

## Viewing guide

1. Citizen Home: choose Klang. Below the forecast, the official warning shows
   area, provider conditions, validity, issue time and checked time.
2. Read official warning expands the full original national bulletin. Other
   states do not fill the default card. Alerts uses the same structured card.
3. Nearby warnings below the map lists fresh JPS station observations within
   10 km of the selected town centre. All alerts preserves the selected town.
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
