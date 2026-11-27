# Missions, Alerts, Settings and guides

Local verification on 27 November 2026 used the user app routes and controlled fixtures for authenticated actions.

| Screen | Change | Verification |
| --- | --- | --- |
| Volunteer Missions | A conflict from the acceptance command keeps the case sheet open and provides a return to available cases. | The route test opened a case, accepted it, received a controlled PT409 conflict, followed the recovery action and checked the empty available list. Existing assigned navigation and ownership checks passed. An integrated simultaneous claim by two hosted accounts remains pending. |
| Alerts | All, Warnings and Updates filter the inbox. Unread records are first within the date-sorted list. Signed-in users can inspect warnings for saved towns. | The controlled screen tests exercised warning and rescue filters. In Chromium at 320 × 700 with touch emulation, all three filters measured 44 px tall. Selecting Updates removed the official warning section and the document stayed within 320 px. |
| Settings | The notification switch shows the confirmed on/off state, a sliding thumb, pending feedback and retry through the same switch after a failed save. Location settings link to real town preferences. | Controlled push tests exercised confirmed changes, a failed mutation and the notification-town retry. Guest Settings had a disabled 44 px switch and Replay guide. At 375 px the default town selector and location permission explanation were visible without horizontal overflow. |
| Home guide | Each role receives its own optional introduction and spotlight guide. Settings can replay the guide. | At 375 × 812 the introduction measured 440 ms for sheet entrance, 380 ms for the backdrop and 360 ms for height. Its bottom stayed at 812 px after Continue. At 320 × 700 with reduced motion the entrance animations were disabled. The guest guide progressed through location and map, Escape dismissed it and replay from Settings returned to the first spotlight. A controlled test checked persistence after dismissal. |

Citizen rescue changes for one SOS now appear together with earlier notices expandable in place. Volunteer Updates reads the trusted application-status query and the authorised mission source. Controlled tests verified the pending application link without a mission read, available cases, and return to an assigned mission. A signed-out browser at 375 px showed the Volunteer sign-in prompt. Current Volunteer status is refreshed on entry or using Refresh.

All 32 tests in the six focused suites passed. After the last guide and setting-state cleanup, the five guide and notification-switch tests passed again. Lint completed with the three existing warnings in weather-related files.

The browser checks used a local development server. Google Maps reported a referrer restriction on the local QA port. Device push delivery, physical-phone interaction and live hosted Volunteer acceptance require separate verification.
