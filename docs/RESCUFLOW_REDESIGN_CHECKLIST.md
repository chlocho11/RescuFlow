# RescuFlow redesign checklist

All agents working on this checklist must address the owner as Chloe in every user-facing chat message.

## Local verification — 27 November 2026

Paused after `83bd1c1`. At 375 px, the Home warning card's refresh button measured 44 px tall and the document fit the viewport. The final user-web production build passed and the complete test run passed all 495 tests across 92 files. Lint completed with three existing weather-related warnings. Owner deferred the two-Volunteer acceptance check under **Map and Cases**. Revisit with two approved test sessions and one labelled, approved, unassigned case. Shared loading, interaction states and the visual pass are complete locally. Next: Admin review and AI.

- [x] Shared navigation and motion. Citizen Alerts moved to the Home bell, Volunteer navigation links to Home, Map and Missions, and guest navigation retains Home and Map. Home and Map content fades while navigation stays mounted. The access, navigation and event suites passed 35 tests. At 375 × 812 in Edge with emulated touch and reduced motion, Home fit the viewport, its animation was disabled, a tap opened Map, and the keyboard changed the selected role on the access screen.

Checked items record local screen implementation. The reports below distinguish controlled tests, browser checks and outstanding hosted or physical-device evidence.

- [x] Home guide and Settings replay. At 375 × 812 in Edge, Start guide opened the introduction, Continue and Back changed its step, and the spotlight supported Next, Back and Skip. Settings replay reopened the first spotlight. Computed sheet, backdrop and height durations were 440, 380 and 360 ms. The location selector was at the upper left with a 44 px target.
- [x] Town preferences. Settings rendered at phone width. A component test verified selecting a supported default town, adding and removing a favourite and keeping saved favourites separate between signed-in accounts on the device.
- [x] Narrow layouts. Home, Map, role selection, Volunteer sign-in, Settings and the development SOS and Volunteer Home fixtures fit a 320 px viewport. On the 375 px Track fixture, opening a case displayed its timeline sheet and Escape dismissed it.
- [x] Shared route loader. Holding the registration module in the local browser displayed “Loading registration…” and its map pin. Reduced motion left the pin still. Releasing the module allowed the route to continue.

The [Home and Map report](reports/home-map-redesign.md), [access, SOS and Track report](reports/access-redesign.md), and [missions, Settings and guides report](reports/missions-settings-redesign.md) document the screen checks. Four rapid Home/Map changes preserved the navigation element and returned to Home. The seven-day disclosure opened seven forecast rows. On the local map, the provider rejected the QA referrer and the app offered Retry. All stations still exposed the timestamped records.

Approved Volunteer case data currently lacks a trusted priority field. The case preview displays that priority is unavailable. A hosted two-account acceptance run, physical phones and push delivery remain outstanding.

## Build order

| Phase | Scope | Completion check |
|---|---|---|
| 1 | Shared layout, Guest Home and public Map. Start with the Water Level map state. | A visitor can check conditions and find Request rescue before signing in. |
| 2 | Role selection, authentication, Citizen onboarding, Home, SOS and Track. | A Citizen can sign in from a rescue action, submit a report and track confirmed progress. |
| 3 | Volunteer application, application status, Home, Cases and My Missions. | Pending applicants can return to Home. Approved Volunteers can accept and continue a mission. |
| 4 | Alerts, Settings, spotlight tours, accessibility and UI cleanup. | Each role can find primary actions on a phone. Secondary screens follow the shared design. |
| 5 | Admin review handoff, rescue verification, AI evaluation and phone push. | One repeatable demo shows what was verified locally, on the deployment and on a physical device. |
| Later | Flood-risk layer, application emails and optional foreground live location. | Each is scoped and verified separately. |

## Guest

### Navigation and entry

- [x] Show **Home** and **Map** in bottom navigation. Put sign-in and secondary destinations in the side menu and remove the separate More page.
- [x] Allow guests to view basic public warnings, rainfall, forecasts and public-safe map layers. Require an eligible Citizen account for SOS submission and tracking.
- [x] Keep **Request rescue** visible on Home. Explain the sign-in requirement and open role selection with Citizen preselected. Add **Already reported? Sign in to track your SOS**. Carry eligible SOS or Track destinations through sign-in and onboarding.
- [x] In phase 4, offer a short first-visit spotlight tour of Home and Map.

### Home

- [x] Put current location or selected town at the top left. Offer manual town selection if location access is declined or unavailable.
- [x] Put the most important active warning near the top. Show measured rainfall intensity and the nearest relevant river or water-level reading. Include station name, source, observation time and clear stale or missing states.
- [x] Use round shortcuts for **Request rescue**, **Preparedness guide**, **Favourite places** and **Map**. Saved favourites are available once signed in. Define the behaviour of **Emergency alarm** before adding that shortcut.
- [x] Place the hourly rainfall forecast below the shortcuts. Collapse the **7-day forecast** by default. Label forecast and measured data clearly and use subtle forecast transitions.

### Public Map

- [x] Use one side layer selector with icons, accessible names and a selected state. Remove duplicate bottom selectors, the separate Warnings layer and sample layers. Use the bottom panel for the active legend, observations or station details.
- [x] Show **Radar**, **Water level**, **Rainfall** and **Shelters** where suitable data is available. Add a top gradient behind controls for readability. Give guests the public flood view.
- [x] Keep pins and the list in sync. Default to nearby stations with recent readings and offer **All stations**. Emphasise positive rainfall, keep valid `0 mm` visible, and label stale and missing readings distinctly. Show water status with colour and text.
- [x] In Water Level, tapping a pin selects and scrolls to its row. Tapping a row pans to the station and enlarges its pin.
- [ ] **Later:** Add **Flood Risk** when the layer and its data are ready.

## Citizen

### Role selection, sign-in and onboarding

- [x] Show both roles before authentication. **Citizen** — Check flood conditions, request rescue and track your report. **Volunteer** — Apply to help and accept rescue missions once approved.
- [x] Offer email and password, **Forgot password**, **Continue with Google** and **Create account**.
- [x] For email signup, collect email, password and confirmation, then verify the email address.
- [x] Collect full name, IC number and contact phone in one onboarding form. Treat the phone as contact information. Remove the separate profile-save screen.
- [x] Open Home or the permitted SOS or Track destination after onboarding. Show distinct loading, validation, verification and retry states.

28 November 2026 — Checked role selection → Citizen sign-in → sign-up in Chrome at 375 × 812 with touch emulation and reduced motion. The role cards use the supplied artwork. Citizen authentication and onboarding reuse its Citizen illustration. The production build passed. Controlled tests cover verification and profile routing. Live email delivery and physical-phone testing remain unverified for this increment.

### Home and navigation

- [x] Use **Home**, **Map**, **SOS** and **Track**, with an **Alerts** bell on Home.
- [x] Reuse the Guest conditions, shortcuts and forecast layout. Surface **Track active SOS** when the Citizen has an active report.
- [x] Let signed-in Citizens manage favourite places. Allow filtering warnings by **Current location** and **Favourite places**.
- [x] In phase 4, offer a first-use spotlight tour for SOS, Track and Alerts.

### SOS and Track

- [x] Make the confirmed location and submit action easy to find. Show submission progress and confirm receipt after the SOS and location are durably saved.
- [x] Keep the Track structure. Emphasise the current step with colour, label and icon, and distinguish completed and upcoming steps.
- [x] Show loading and unavailable states. Use confirmed progress and restrict tracking to the report owner.

### Map and Alerts

- [x] Reuse public Map layers and station interactions. Where case visibility is authorised, show cases as pins with a compact selected preview and remove the persistent bottom case list.
- [x] Use a safe reference or brief label, approximate distance where appropriate, and a trusted priority label when available. Keep victim names and precise SOS locations private. Use the top gradient behind the Flood and Cases controls.
- [x] Put the most important active alert first. Use **Warnings** for flood and weather information and **Updates** for the user's SOS events. Group repeated notices for the same event.

## Volunteer

### Sign-in and application

- [x] Reuse role selection and the same email/password and Google options. Open the application after authentication and required verification for eligible new applicants.
- [x] Collect name as on IC, contact number, IC number, signed-in email, optional organisation, IC copy and a relevant certificate.
- [x] Place format, readability, example and maximum-size instructions beside each upload. Follow existing accepted types and size limits, and keep documents private.
- [x] Show upload progress followed by **Saving your application…**, prevent duplicate submission and open **Application status** after confirmed receipt.

### Pending and approved entry

- [x] Consider the orange-clad rescue volunteer illustration as a full-page handoff after sign-in while checking Volunteer access and determining the destination. Show **Checking your Volunteer access…** and open the correct screen as soon as it is ready. Keep the illustration still for reduced motion and offer retry if the access check fails.
- [x] Give application status consistent spacing and a clear explanation of the current state. Let pending applicants return to Home and reopen status from a Home card.
- [x] Restrict mission access to approved Volunteers. On every approved login, including first approval, open Volunteer Home or a permitted mission destination directly.
- [x] In phase 4, show a welcome on Volunteer Home with a skippable first-use spotlight tour.
- [ ] **Later:** Prepare application-received, approved and rejected emails. Verify actual delivery to the validated address once a sender is configured.

### Home and My Missions

- [x] Reuse the Citizen location header, warnings and forecast components. Put **Continue mission** first when there is an ongoing assignment. Show waiting, ongoing and completed work with clear destinations.
- [x] Add **My Mission** and **Safety Guide** shortcuts and a clear Map entry. Use **Home**, **Map** and **My Missions** for approved Volunteers, and **Home** and **Map** for pending applicants.
- [x] Keep mission actions and progress inside the shared frame. Use the saved assigned rescue location for Google Maps navigation.
- [x] Replace More with the side menu. Keep Alerts accessible from Home for relevant weather warnings and actionable mission or application updates.

### Map and Cases

- [x] Reuse the Citizen Map styling, gradient, layer controls and station interactions.
- [x] Show available cases on the map. Tapping a pin opens a compact preview styled like the Home mission card, with **Accept** for eligible Volunteers.
- [x] Use consistent colours and text labels for the three priority levels where a trusted priority exists. Display unknown priority clearly.
- [ ] Test the existing atomic acceptance with two approved Volunteers viewing the same case. Verify one assignment, an unavailable message for the other Volunteer, and removal of the taken case from the refreshed list. Also test near-simultaneous acceptance.

## Shared Settings, tours and cleanup

- [x] Include default town, favourites where available, notification preferences, **Replay guide**, and relevant account and sign-out actions.
- [x] Remove the emergency contact list from the side menu. If included, put a clearly labelled **Call 999** dialler action near the bottom and keep it distinct from **Request rescue**.
- [x] Show spotlight tours once per role experience, with one highlighted control against a dim background. Include **Back**, **Next** and **Skip**, accessible focus and reduced motion.
- [x] Share skeletons and progress states for content, sign-in, uploads and submissions. Give buttons and toggles consistent pressed, selected, focus and hover states. Keep controls responsive during animation.
- Shared loading verification (28 November): sign-in, application upload/save, SOS submission, mission acceptance and progress updates share the inline indicator. Registration, SOS, Track and missions reuse the loading placeholder. Four focused suites passed (25 tests), including the 12 mission tests rerun after the placeholder change. Home weather contrast was checked in-browser with cloudy, night-cloudy and daytime rain styles; Home fit a 375 px viewport.
- Interaction verification (28 November): at 375 × 812 with touch and reduced motion emulated, Citizen Settings switched off with Space and on with Enter, retained a 3 px focus ring and had no thumb transition. Volunteer Home availability switched on and off. Both controls measured 44 px high. Eleven notification and availability tests passed.
- [x] Remove obsolete components, markup and CSS after each replacement is verified. Check shared style references and exercise mobile layouts, other roles, menus, dialogs and error states before deleting shared rules.

Cleanup verification (28 November): removed unused Home area-control, picker, results and weather-icon styles. Citizen and Volunteer Home previews both fit 375 × 812 without horizontal overflow. The production build and 24 Home, header and side navigation tests passed, including favourites, location failure, Escape and failed sign-out.

## Animation guide by page

Apply basic press, focus and loading states with each screen build. Add custom transitions and spotlight tours in phase 4. The demos below supplied the reference interactions.

| Page or flow | Effect to use | Reference |
|---|---|---|
| **Guest Home and navigation** | Give round shortcuts a subtle press effect. Keep the navigation in place and briefly fade the content when moving between Home and Map. Expand the 7-day forecast in place. | [Motion gestures](https://motion.dev/examples/react-gestures) · [React Router view transitions](https://reactrouter.com/how-to/view-transitions) · [Animate UI](https://animate-ui.com/) |
| **Guest, Citizen and Volunteer Map** | Keep the map mounted while switching layers. Fade in the selected layer’s details panel. On a pin tap, scroll the matching row into view. On a row tap, pan to the station and briefly enlarge its pin. Open the selected case preview with a short slide or fade. | [Motion animations](https://motion.dev/docs/react-animation) · [Animate UI](https://animate-ui.com/) |
| **Role selection, sign-in and Citizen onboarding** | Give role cards clear selected and pressed states. Keep the header steady while the form content crossfades between sign-in, signup, verification and onboarding. Show verification or submission progress on the action itself. | [Motion gestures](https://motion.dev/examples/react-gestures) · [Motion enter and exit animations](https://motion.dev/docs/react-animation) |
| **Citizen and Volunteer Home** | Reuse Guest shortcut and forecast effects. Briefly fade in the active SOS or mission card when it first appears. Keep warnings visible as they update. | [Motion animations](https://motion.dev/docs/react-animation) · [Animate UI](https://animate-ui.com/) |
| **Citizen SOS and Track** | Give **Submit SOS** immediate press feedback and a visible submitting state. Fade in confirmation after the server saves the report. In Track, briefly highlight the newly confirmed step as its label and icon update. | [Motion gestures](https://motion.dev/examples/react-gestures) · [Motion animations](https://motion.dev/docs/react-animation) |
| **Volunteer application and status** | Keep the form visible and prevent duplicate submissions. Show document upload progress when measurable, then switch to **Saving your application…**. Open Application status after confirmed receipt. Briefly highlight a changed status when it next loads. | [Animate UI](https://animate-ui.com/) · [Motion animations](https://motion.dev/docs/react-animation) |
| **Volunteer Cases and My Missions** | Keep the case preview open while **Accept** is pending. After confirmation, transition to the assigned mission. If the case is already taken, show the unavailable message in the preview before offering a return to available cases. Use the same expand-and-collapse effect on mission detail panels. | [Motion enter and exit animations](https://motion.dev/docs/react-animation) · [Animate UI](https://animate-ui.com/) |
| **Alerts** | Move a short selection indicator between **Warnings** and **Updates**. Expand grouped notices in place. Keep high-priority notices immediately visible. | [Animate UI](https://animate-ui.com/) |
| **Settings and side menu** | Slide the toggle thumb between labelled states. Use a short slide for the side menu with a dim overlay. Show the confirmed notification preference once saved. | [Radix Switch demo](https://www.radix-ui.com/primitives/docs/components/switch) · [Animate UI](https://animate-ui.com/) |
| **Onboarding welcome and guided setup** | Ease the bottom sheet upward on open while the backdrop gradually dims. Keep the bottom edge anchored and smoothly animate the height as **Continue** and **Back** move between steps of different lengths. Keep the backdrop steady between steps and offer **Close**. | [Pinterest bottom-sheet reference](https://www.pinterest.com/pin/511862313918414711/) |
| **First-visit tours** | Dim the background and highlight one control at a time. Offer **Back**, **Next** and **Skip**. Use the first-run and multi-page recipes for role-specific tours and **Replay guide**. | [Driver.js tour demo](https://driverjs.com/docs/tour-basics) · [Driver.js recipes](https://driverjs.com/docs/recipes) |

- [x] Use the approved inline sign-in spinner with **Signing in…** during authentication. Keep the button in place and prevent duplicate taps while it is busy.
- [x] Use the approved preview as a starting point for onboarding motion. The sheet entrance is about 440 ms, the backdrop fades in over about 380 ms, and the height changes over about 360 ms with a short content fade. Keep the welcome optional and available from Home so approved Volunteers can continue directly to Home or their mission.
- [x] Honour reduced-motion preferences. Use instant page and state changes, instant station scrolling and a direct map position change where applicable. Preserve the visible selection, status and focus cues.
- [x] Check the effects on touch and keyboard. Keep SOS, warnings, confirmations and errors immediately readable. Check that rapid taps and switching between pages leave each screen in the correct state.

Open-source repositories for the references above are [Motion](https://github.com/motiondivision/motion), [Animate UI](https://github.com/imskyleen/animate-ui), [Radix Primitives](https://github.com/radix-ui/primitives), [React Router](https://github.com/remix-run/react-router) and [Driver.js](https://github.com/kamranahmedse/driver.js).

## Visual direction from the nine references

- [x] **Shared visual system (image 9).** Use white, black and neutral greys with the supplied blue swatch as the sole accent for app controls, illustrations and selected states. Use comfortable body text, strong headings and consistent spacing and alignment. Group each section in a card, panel, sheet or navigation group. Use labels, icons and fill to distinguish urgency and status. Preserve source legends on data overlays where the colours encode measured values.
- Phone visual pass (28 November): Guest Home and the Citizen and Volunteer Home previews fit 375 × 812. Main card titles measured 18 px with their left edges at 37 px. Checked 375 px document widths on role selection, public Map, SOS, Track, Alerts, Settings, Volunteer application and missions. Production build passed. These were emulated phone checks.
- [x] **Role selection (image 1).** Place Citizen and Volunteer side by side in equal selectable cards, each with an original illustration, role name and one short description. Check enlarged text and allow the cards to stack when needed. Use the owner-supplied Citizen and Volunteer artwork in its original colours. Give the selected direction subtle motion and a static reduced-motion state.
- [x] **Preparedness (image 2).** Use three illustrated cards for Before, During and After, each with a short summary and a clear way to read the full guidance.
- [x] **Track detail (image 3).** When a Citizen selects their own case, open a detail sheet with a case summary, status, confirmed timeline and assigned Volunteer section where applicable. Render actual timestamps and only actions the viewer has permission to use.
- [x] **Side navigation (image 4).** Use rounded groups with divided rows, consistent label alignment, chevrons for destinations and blue toggles for supported settings. Populate each group with role-appropriate actions from this checklist.
- [x] **Map layers (image 5).** Use compact controls over the map, a legible top gradient, a legend for the selected layer and a bottom details panel. Add playback controls where the selected layer has a real time series.
- [x] **Home forecast and shortcuts (image 6).** Try subtle illustrated rain or cloud motion inside the forecast card, with a static fallback. Keep water-level readings and timestamps on a stable surface. Group quick actions in one panel with circular illustrations and readable labels.
- [x] **Loading (image 7).** Use the supplied orange rescuer during delayed Volunteer access checks and a map-pin ripple during Citizen route loading. Pair both with an action-specific label. Keep inline authentication and submission indicators for active forms and use static fallbacks for reduced motion.
- [x] **Warnings and cases (image 8).** Use one compact card layout with a relevant illustration on the left and the title, priority or severity, and useful metadata on the right. Use rain, lightning or rescue imagery as appropriate and keep the same component styling across Citizen and Volunteer.

## Integration, verification and later work

- [ ] **Rescue demo (deferred by owner, 28 November):** Revisit the single-case flow with signed-in Citizen, Admin and approved Volunteer test sessions. Keep the two-Volunteer race as a separate deferred check. Original demo scope: Guest checks conditions → Citizen submits SOS → Admin reviews and approves → two Volunteers try to accept → one is assigned → Citizen sees the update.
- [ ] **Admin review and AI:** Confirm what the supervisor means by “AI in and out.” Use the local pilot to demonstrate multilingual SOS extraction alongside the original report for Admin and a reviewed brief for the assigned Volunteer. Measure extraction accuracy, unsupported claims and latency. Hosted AI and provider spending require separate approval.
  - Local Admin pilot: structured message facts, form selections, discrepancy flags, faithful multilingual cleanup and original excerpts. [Controlled example and setup](../ai-service/README.md). Local saved SOS → worker → loopback FastAPI → database → reviewer RPC verified with synthetic data; Admin card render verified against the exported response. Fresh model evaluation and automatic enqueue remain pending.
- [ ] **Web Push:** On an authorised HTTPS test deployment, start with **A volunteer has been assigned to your SOS**. Verify actual receipt with the app open and closed on Android Chrome and an iPhone Home Screen installation. Verify that tapping the notification opens the correct signed-in report.
- [ ] **Later, if time allows:** Add foreground Volunteer location sharing during **En route**, visible only to the Citizen linked to that SOS. Show a timestamped last position when sharing pauses and stop sharing when the mission closes.
- [ ] **Before the demo:** Verify narrow screens and physical phones, including location denial, slow loading and stale-case acceptance. Record local, deployed and physical-device evidence separately.

## Local redesign commits

- `02f8ef5` Show inline pending feedback on the active sign-in method
- `f0410c3` Delay illustrated Volunteer access check for fast sign-ins
- `8a7c1bd` Prioritize measured conditions and quick actions on Home
- `1012c40` Report confirmed document uploads and application saving progress
- `10342f7` Keep navigation steady and surface rescue alerts on Home
- `dd76d79` Recover in the mission sheet when another Volunteer claims a case
- `879aea0` Show inline SOS progress during confirmed submission
- `d7771c4` Open tracked cases in a consistent accessible detail sheet
- `36d5441` Return citizens to the intended screen after confirmed onboarding
- `269302f` Prioritize and filter warnings and rescue updates
- `723013c` Show confirmed notification state with a labelled animated switch
- `900944f` Manage default and favourite forecast towns on this device
- `9d0a2cd` Guide first visits with an optional welcome sheet and replayable spotlight
- `0a52152` Connect role guides, replay and application status to Home
- `1f53015` Link active map layers to filtered stations and case previews
- `e4098f2` Retire the superseded Volunteer More screen
- `23b1a8c` Share the UID-scoped Volunteer application status lookup
- `8791dd1` Align access and application screens for touch and reduced motion
- `3e8394f` Respect map motion preferences and report rejected basemap access
- `9a0dd84` Accept a selected rescue case from its Volunteer map preview
- `197a2a0` Connect measured Home conditions, saved towns and mission shortcuts
- `8827adc` Reuse accessible location loading feedback across Citizen routes
- `db46ea7` Highlight confirmed application status changes and record access checks
- `a5c2b29` Group SOS history and surface trusted Volunteer updates
- `3df3ba8` Align mission cards and animate confirmed-action sheets
- `44ac653` Finalize guide and notification state and record local checks
- `cc4bd96` Use the shared action colour for emergency shortcuts
- `2e70286` Unify SOS and Track control colours with the shared palette
- `34c3664` Simplify the map sheet and share radar controls across roles
- `6078165` Scope public Home subscriptions to the signed-in role
- `122ebcf` Identify the official warning source and weather type
- `83bd1c1` Align Home guide actions and enlarge the warning refresh target
- 28 Nov 2026 Guest Map recheck: 375 x 812 Chrome at localhost:5173, icon-only side layers. All stations displayed 67 markers for Klang. Row selection highlighted the matching marker; dispatching its Google Maps selection event opened the sheet and selected the matching row. Port 5188 was rejected by Maps referrer restrictions.
- 28 Nov 2026 update superseding the All stations selector: side icons have visible labels. Water level and rainfall use Filter by town, defaulting to Home. At 375 px, Klang displayed eight matching rows/pins; switching to Subang Jaya updated the stations and reload retained the filter. Home search to Map also selected Subang Jaya. Expanded panels offer reload; grabber retains accessible expand/collapse. 22 focused tests and production build passed.
- At 375 px verified the searchable town list (92 supported towns), zero station markers in Radar, and collapse of the playback content to zero height. Radar and Forecast share the station puller and rounded top corners. Forecast starts over Selangor at zoom 8. Map and playback suites passed (18 tests); production build passed.
- Map header uses a gray gradient. Water-level pins and numbers use red from the station-specific JPS Warning threshold upward. Browser verified Bandar Klang Warning 2.70 m and Danger 3.00 m with stale reading labelled unknown. Map and threshold suites passed (22 tests); production build passed.
- Water level keeps town default and offers All stations. At 375 px Ampang expanded from 13 to 67 rows. Forecast had 12 manual hourly stops; changing to 6 am MYT settled without an error. Map viewport changes retain the active overlay. Radar retains playback. Build and 39 focused tests passed.
- Shelter card review at 375 px: Selangor selection displayed the Sungai Binjai record, occupancy 10.38%, 83 people and 22 families. Verified inherited Source Sans 3 and the collapsed white-to-gray sheet gradient. Radar source moved from the panel to compact map attribution. Build and 19 focused tests passed.
- Water-level card design applied: matching green Normal, yellow Warning, red Danger and gray unknown/stale pins and numbers; Alert retains a separate amber state. Ampang checked in Chrome at 375 x 812: card and filter aligned at x=16 and x=359, with 13 markers. Production build and 23 map/threshold tests passed.
- Cases legend uses three bordered priority badges; map bottom fades to gray. Water, rainfall and shelter lists use compact white cards on gray. At 375 px the first Ampang rainfall card measured 120 px high without horizontal overflow. Build and 20 focused tests passed.
- At 375 px the rainfall row displayed 0.0 mm without the Last hour prefix, and Radar playback had 12 px additional bottom padding. All 16 map tests and the production build passed.

28 November 2026 — Home warning cards use an orange edge, weather icon, yellow Warning badge and official expiry for current and favourite locations. Both HomeWarnings component tests passed. Live active-warning appearance awaits a matching feed.

Shared segmented controls — Verified Alerts at 375 px in Chrome touch emulation. Switching to Warnings selected the gray pill with blue text, all controls measured 44 px high, and the row fit its container. User web production build passed.

Phone segmented controls — At 375 × 812, selected Active on Track and Missions, Cases on the Volunteer map and Selangor on Shelters. All four rows fit without internal overflow. Track used the development preview, Shelters the public map, and the Volunteer components an isolated local render without a signed-in account. Captures are in reports/evidence/phone-segments.

Citizen SOS and Track — Verified at 375 × 812 in the local development preview with simulated geolocation and a fictional SOS. Confirmed the point, reviewed the request, submitted, opened its matching case from the receipt, dismissed with Escape, filtered Completed and opened a separate example case. Case detail had no horizontal overflow. Ten focused tests and the production build passed. [Phone flow](reports/evidence/citizen-sos-track/flow.jpg).

Citizen rescue reference pattern — The SOS receipt and case sheet use the shared timeline. The case groups Volunteer identity and permitted contact actions together. Verified receipt-to-case navigation, case selection and the completed timeline at 375 × 812 with a fictional local submission. 27 focused tests passed. [Completed case](reports/evidence/rescue-pattern/06-completed.png).

375 × 812 browser check — Favourite places retained its centered 343 × 620 bounds with all, matching and empty results. Verified the centered Track dialog, grouped case details, and SOS progress through a local sample submission. Production build passed.

Volunteer sign-in and application — Reused the orange rescuer on authentication, verification, application and status. At 375 × 812 checked role → sign-in, then exercised verification, delayed access check, document submission, saving and pending status with an isolated identity and in-memory service. No hosted submission, email delivery or real document upload was tested. 41 focused access tests and the production build passed. [Phone flow](reports/evidence/volunteer-application-flow/flow.jpg).

Volunteer Home and missions — Verified at 375 × 812 with an isolated mission source. Home displayed Waiting, Ongoing and Completed. In the mission workspace, opened a waiting case, accepted, marked on the way, began assistance, completed, and found the case in Completed. Reused the shared Track timeline with confirmed/pending labels when event times are unavailable. 21 focused tests and production build passed. Hosted acceptance contention and a physical device remain unverified. [Phone flow](reports/evidence/volunteer-mission-flow/flow.jpg).

Volunteer Home and Missions palette — Reused the existing Icons8 SOS, checklist and map artwork. Checked the neutral cards and primary actions from waiting through completion at 375 × 812 in the local preview. Production build passed.

Citizen and Volunteer Alerts — Checked All, Warnings and Updates at 375 × 812 using labelled example data. Citizen history expanded by case, Volunteer mission and application updates remained separate from warnings. Both pages fit without horizontal scrolling. Focused tests include ordering explicit Danger/Bahaya and Severe/Buruk headlines. Production build passed. [Phone comparison](reports/evidence/role-alerts/phone.jpg).

Settings — Verified grouped Citizen and Volunteer screens at 375 × 812, toggled each role's local weather banner setting, reloaded to confirm persistence and followed the Replay guide links. Citizen browser push remains account- and permission-dependent. 12 focused tests passed. [Phone comparison](reports/evidence/role-settings/phone.jpg).

Home sunrise correction — Selected-town coordinates and the current Malaysian date/time determine the daylight phase. At phone width, a controlled 07:00–07:15 MYT browser resume changed night-clear to sunny with the same fresh observation; advancing to 08:30 with that stale observation produced neutral. Daytime precipitation keeps its weather animation with a light overlay. Seven focused tests and the user-web build passed.

Spotlight tours — Replayed Guest (2 controls), Citizen (5) and Volunteer (4) at 375 × 812. Measured each highlight against the target and confirmed Done dismissed all three. Component tests covered first visit, Back, Next, Skip and remembered dismissal. Citizen Settings preview now replays the Citizen guide.

- Owner UI direction, 1 December 2026: favour concise labels, visual grouping, familiar icons and meaningful status colours across the app. Keep labels alongside status colours for accessibility; retain essential safety and data context in details. Replaced the Water level explanation with a compact Normal (green), Warning (yellow), Danger (red), No recent data (gray) legend shared by Guest, Citizen and Volunteer Map.
