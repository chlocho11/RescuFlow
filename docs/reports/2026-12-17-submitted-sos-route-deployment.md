# Submitted-SOS route deployment — 17 December 2026

## Scope
Owner authorised the required route migration and rescue-route function only. No Firebase release, unrelated migrations, new SOS, or paid AI calls were made.

## Hosted changes
- Applied 202612150003_route_to_live_citizen and 202612160001_route_to_submitted_sos in one transaction. The first is the required destination-coordinate dependency; the final function targets the original submitted SOS point, not the Citizen live GPS.
- Exact committed SQL was recorded and read back; all pre-existing migration history was preserved. Re-running the helper confirmed both already applied and the final submitted_sos function.
- Deployed only rescue-route to hakzfybequdjnkczexhy.

## Verification
- Local database location/ownership/expiry/transition harness passed.
- Three focused frontend test files passed, eight tests total.
- Signed-in approved Volunteer normal mission entry at 375 x 812: existing TEST ONLY case 92fb28ee-b9ff-45a6-b02b-ec7d68c49298, assistance_in_progress. Original report, assignment and mission status preserved.
- Browser location permission granted by owner. Controlled Chrome geolocation was used, not physical GPS.
- Actual hosted Edge response: ready, destinationKind submitted_sos, 1394 metres, 335 seconds, eight road instruction steps and encoded geometry. UI showed 1.4 km, 6 min, Volunteer marker and submitted SOS marker. No horizontal document overflow.
- Initial simulated point off-road correctly showed off-route notice. Follow-up on-road movement and stop verification recorded below.
- Physical iPhone GPS/navigation is pending owner confirmation; foreground location only. Routes are road estimates, not flood-safe routing.

## Phone entry
https://rescuflow.web.app/volunteer/missions?case=92fb28ee-b9ff-45a6-b02b-ec7d68c49298&tab=active
Use the approved assigned Volunteer account, open the mission, tap Share my location and allow location. Keep the app open. Stop sharing when finished. Do not complete this labelled case merely for route testing.

### Final browser checks
- Simulated movement onto the returned road geometry replaced off-route with the next actual instruction and 30 m ahead. Reduced-motion emulation remained enabled.
- Stop sharing confirmed Location sharing stopped through the normal button. Simulation no longer publishes GPS. No mission transition was performed.
- A phone-width screenshot was shown inline. Physical-device verification remains pending; do not mark physical GPS complete.
