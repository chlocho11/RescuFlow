# RescuFlow redesign checklist

## Local verification — 27 November 2026

- [x] Shared navigation and motion. Citizen Alerts moved to the Home bell, Volunteer navigation links to Home, Map and Missions, and guest navigation retains Home and Map. Home and Map content fades while navigation stays mounted. The access, navigation and event suites passed 35 tests. At 375 × 812 in Edge with emulated touch and reduced motion, Home fit the viewport, its animation was disabled, a tap opened Map, and the keyboard changed the selected role on the access screen.

The remaining sections give the page-by-page implementation brief and acceptance criteria.

- [x] Home guide and Settings replay. At 375 × 812 in Edge, Start guide opened the introduction, Continue and Back changed its step, and the spotlight supported Next, Back and Skip. Settings replay reopened the first spotlight. Computed sheet, backdrop and height durations were 440, 380 and 360 ms. The location selector was at the upper left with a 44 px target.
- [x] Town preferences. Settings rendered at phone width. A component test verified selecting a supported default town, adding and removing a favourite and keeping saved favourites separate between signed-in accounts on the device.
- [x] Narrow layouts. Home, Map, role selection, Volunteer sign-in, Settings and the development SOS and Volunteer Home fixtures fit a 320 px viewport. On the 375 px Track fixture, opening a case displayed its timeline sheet and Escape dismissed it.
- [x] Shared route loader. Holding the registration module in the local browser displayed “Loading registration…” and its map pin. Reduced motion left the pin still. Releasing the module allowed the route to continue.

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

- [ ] Show **Home** and **Map** in bottom navigation. Put sign-in and secondary destinations in the side menu and remove the separate More page.
- [ ] Allow guests to view basic public warnings, rainfall, forecasts and public-safe map layers. Require an eligible Citizen account for SOS submission and tracking.
- [ ] Keep **Request rescue** visible on Home. Explain the sign-in requirement and open role selection with Citizen preselected. Add **Already reported? Sign in to track your SOS**. Carry eligible SOS or Track destinations through sign-in and onboarding.
- [ ] In phase 4, offer a short first-visit spotlight tour of Home and Map.

### Home

- [ ] Put current location or selected town at the top left. Offer manual town selection if location access is declined or unavailable.
- [ ] Put the most important active warning near the top. Show measured rainfall intensity and the nearest relevant river or water-level reading. Include station name, source, observation time and clear stale or missing states.
- [ ] Use round shortcuts for **Request rescue**, **Preparedness guide**, **Favourite places** and **Map**. Saved favourites are available once signed in. Define the behaviour of **Emergency alarm** before adding that shortcut.
- [ ] Place the hourly rainfall forecast below the shortcuts. Collapse the **7-day forecast** by default. Label forecast and measured data clearly and use subtle forecast transitions.

### Public Map

- [ ] Use one side layer selector with icons, accessible names and a selected state. Remove duplicate bottom selectors, the separate Warnings layer and sample layers. Use the bottom panel for the active legend, observations or station details.
- [ ] Show **Radar**, **Water level**, **Rainfall** and **Shelters** where suitable data is available. Add a top gradient behind controls for readability. Give guests the public flood view.
- [ ] Keep pins and the list in sync. Default to nearby stations with recent readings and offer **All stations**. Emphasise positive rainfall, keep valid `0 mm` visible, and label stale and missing readings distinctly. Show water status with colour and text.
- [ ] In Water Level, tapping a pin selects and scrolls to its row. Tapping a row pans to the station and enlarges its pin.
- [ ] **Later:** Add **Flood Risk** when the layer and its data are ready.

## Citizen

### Role selection, sign-in and onboarding

- [ ] Show both roles before authentication. **Citizen** — Check flood conditions, request rescue and track your report. **Volunteer** — Apply to help and accept rescue missions once approved.
- [ ] Offer email and password, **Forgot password**, **Continue with Google** and **Create account**.
- [ ] For email signup, collect email, password and confirmation, then verify the email address.
- [ ] Collect full name, IC number and contact phone in one onboarding form. Treat the phone as contact information. Remove the separate profile-save screen.
- [ ] Open Home or the permitted SOS or Track destination after onboarding. Show distinct loading, validation, verification and retry states.

### Home and navigation

- [ ] Use **Home**, **Map**, **SOS** and **Track**, with an **Alerts** bell on Home.
- [ ] Reuse the Guest conditions, shortcuts and forecast layout. Surface **Track active SOS** when the Citizen has an active report.
- [ ] Let signed-in Citizens manage favourite places. Allow filtering warnings by **Current location** and **Favourite places**.
- [ ] In phase 4, offer a first-use spotlight tour for SOS, Track and Alerts.

### SOS and Track

- [ ] Make the confirmed location and submit action easy to find. Show submission progress and confirm receipt after the SOS and location are durably saved.
- [ ] Keep the Track structure. Emphasise the current step with colour, label and icon, and distinguish completed and upcoming steps.
- [ ] Show loading and unavailable states. Use confirmed progress and restrict tracking to the report owner.

### Map and Alerts

- [ ] Reuse public Map layers and station interactions. Where case visibility is authorised, show cases as pins with a compact selected preview and remove the persistent bottom case list.
- [ ] Use a safe reference or brief label, approximate distance where appropriate, and a trusted priority label when available. Keep victim names and precise SOS locations private. Use the top gradient behind the Flood and Cases controls.
- [ ] Put the most important active alert first. Use **Warnings** for flood and weather information and **Updates** for the user's SOS events. Group repeated notices for the same event.

## Volunteer

### Sign-in and application

- [ ] Reuse role selection and the same email/password and Google options. Open the application after authentication and required verification for eligible new applicants.
- [ ] Collect name as on IC, contact number, IC number, signed-in email, optional organisation, IC copy and a relevant certificate.
- [ ] Place format, readability, example and maximum-size instructions beside each upload. Follow existing accepted types and size limits, and keep documents private.
- [ ] Show **Submitting application…**, prevent duplicate submission and open **Application status** after confirmed receipt.

### Pending and approved entry

- [ ] Consider the orange-clad rescue volunteer illustration as a full-page handoff after sign-in while checking Volunteer access and determining the destination. Show **Checking your Volunteer access…** and open the correct screen as soon as it is ready. Keep the illustration still for reduced motion and offer retry if the access check fails.
- [ ] Give application status consistent spacing and a clear explanation of the current state. Let pending applicants return to Home and reopen status from a Home card.
- [ ] Restrict mission access to approved Volunteers. On every approved login, including first approval, open Volunteer Home or a permitted mission destination directly.
- [ ] In phase 4, show a welcome on Volunteer Home with a skippable first-use spotlight tour.
- [ ] **Later:** Prepare application-received, approved and rejected emails. Verify actual delivery to the validated address once a sender is configured.

### Home and My Missions

- [ ] Reuse the Citizen location header, warnings and forecast components. Put **Continue mission** first when there is an ongoing assignment. Show waiting, ongoing and completed work with clear destinations.
- [ ] Add **My Mission** and **Safety Guide** shortcuts and a clear Map entry. Use **Home**, **Map** and **My Missions** for approved Volunteers, and **Home** and **Map** for pending applicants.
- [ ] Keep mission actions and progress inside the shared frame. Use the saved assigned rescue location for Google Maps navigation.
- [ ] Replace More with the side menu. Keep Alerts accessible from Home for relevant weather warnings and actionable mission or application updates.

### Map and Cases

- [ ] Reuse the Citizen Map styling, gradient, layer controls and station interactions.
- [ ] Show available cases on the map. Tapping a pin opens a compact preview styled like the Home mission card, with **Accept** for eligible Volunteers.
- [ ] Use consistent colours and text labels for the three priority levels where a trusted priority exists. Display unknown priority clearly.
- [ ] Test the existing atomic acceptance with two approved Volunteers viewing the same case. Verify one assignment, an unavailable message for the other Volunteer, and removal of the taken case from the refreshed list. Also test near-simultaneous acceptance.

## Shared Settings, tours and cleanup

- [ ] Include default town, favourites where available, notification preferences, **Replay guide**, and relevant account and sign-out actions.
- [ ] Remove the emergency contact list from the side menu. If included, put a clearly labelled **Call 999** dialler action near the bottom and keep it distinct from **Request rescue**.
- [ ] Show spotlight tours once per role experience, with one highlighted control against a dim background. Include **Back**, **Next** and **Skip**, accessible focus and reduced motion.
- [ ] Share skeletons and progress states for content, sign-in, uploads and submissions. Give buttons and toggles consistent pressed, selected, focus and hover states. Keep controls responsive during animation.
- [ ] Remove obsolete components, markup and CSS after each replacement is verified. Check shared style references and exercise mobile layouts, other roles, menus, dialogs and error states before deleting shared rules.

## Animation guide by page

Apply basic press, focus and loading states with each screen build. Add custom transitions and spotlight tours in phase 4. The demos below are references to use when the UI design arrives.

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

- [ ] Use the approved inline sign-in spinner with **Signing in…** during authentication. Keep the button in place and prevent duplicate taps while it is busy.
- [ ] Use the approved preview as a starting point for onboarding motion. The sheet entrance is about 440 ms, the backdrop fades in over about 380 ms, and the height changes over about 360 ms with a short content fade. Keep the welcome optional and available from Home so approved Volunteers can continue directly to Home or their mission.
- [ ] Honour reduced-motion preferences. Use instant page and state changes, instant station scrolling and a direct map position change where applicable. Preserve the visible selection, status and focus cues.
- [ ] Check the effects on touch and keyboard. Keep SOS, warnings, confirmations and errors immediately readable. Check that rapid taps and switching between pages leave each screen in the correct state.

Open-source repositories for the references above are [Motion](https://github.com/motiondivision/motion), [Animate UI](https://github.com/imskyleen/animate-ui), [Radix Primitives](https://github.com/radix-ui/primitives), [React Router](https://github.com/remix-run/react-router) and [Driver.js](https://github.com/kamranahmedse/driver.js).

## Visual direction from the nine references

- [ ] **Shared visual system (image 9).** Use white, black and neutral greys with the supplied blue swatch as the sole accent for app controls, illustrations and selected states. Use comfortable body text, strong headings and consistent spacing and alignment. Group each section in a card, panel, sheet or navigation group. Use labels, icons and fill to distinguish urgency and status. Preserve source legends on data overlays where the colours encode measured values.
- [ ] **Role selection (image 1).** Place Citizen and Volunteer side by side in equal selectable cards, each with an original illustration, role name and one short description. Check enlarged text and allow the cards to stack when needed. Compare four matched illustration directions before choosing: pixel art, soft 3D, flat editorial and isometric. Give the selected direction subtle motion and a static reduced-motion state.
- [ ] **Preparedness (image 2).** Use three illustrated cards for Before, During and After, each with a short summary and a clear way to read the full guidance.
- [ ] **Track detail (image 3).** When a Citizen selects their own case, open a detail sheet with a case summary, status, confirmed timeline and assigned Volunteer section where applicable. Render actual timestamps and only actions the viewer has permission to use.
- [ ] **Side navigation (image 4).** Use rounded groups with divided rows, consistent label alignment, chevrons for destinations and blue toggles for supported settings. Populate each group with role-appropriate actions from this checklist.
- [ ] **Map layers (image 5).** Use compact controls over the map, a legible top gradient, a legend for the selected layer and a bottom details panel. Add playback controls where the selected layer has a real time series.
- [ ] **Home forecast and shortcuts (image 6).** Try subtle illustrated rain or cloud motion inside the forecast card, with a static fallback. Keep water-level readings and timestamps on a stable surface. Group quick actions in one panel with circular illustrations and readable labels.
- [ ] **Loading (image 7).** Try a small walking rescuer for longer Volunteer loading states and a matching map-pin ripple for Citizen or Guest. Pair both with an action-specific label. Keep inline authentication and submission indicators for active forms and use static fallbacks for reduced motion.
- [ ] **Warnings and cases (image 8).** Use one compact card layout with a relevant illustration on the left and the title, priority or severity, and useful metadata on the right. Use rain, lightning or rescue imagery as appropriate and keep the same component styling across Citizen and Volunteer.

## Integration, verification and later work

- [ ] **Rescue demo:** Guest checks conditions → Citizen submits SOS → Admin reviews and approves → two Volunteers try to accept → one is assigned → Citizen sees the update.
- [ ] **Admin review and AI:** Confirm what the supervisor means by “AI in and out.” Use the local pilot to demonstrate multilingual SOS extraction alongside the original report for Admin and a reviewed brief for the assigned Volunteer. Measure extraction accuracy, unsupported claims and latency. Hosted AI and provider spending require separate approval.
- [ ] **Web Push:** On an authorised HTTPS test deployment, start with **A volunteer has been assigned to your SOS**. Verify actual receipt with the app open and closed on Android Chrome and an iPhone Home Screen installation. Verify that tapping the notification opens the correct signed-in report.
- [ ] **Later, if time allows:** Add foreground Volunteer location sharing during **En route**, visible only to the Citizen linked to that SOS. Show a timestamped last position when sharing pauses and stop sharing when the mission closes.
- [ ] **Before the demo:** Verify narrow screens and physical phones, including location denial, slow loading and stale-case acceptance. Record local, deployed and physical-device evidence separately.
