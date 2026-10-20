# RescuFlow frontend design-validation build

Owner-authorized frontend-only implementation, 15 October 2026. The current UI/UX Product Specification v1 and the owner's latest native iOS visual-system replacement govern the experience, superseding the earlier slate palette. The approved production architecture remains unchanged.

## Start both applications

Use Node and npm with the lockfiles in each application. Install dependencies with `npm ci` in each folder when necessary.

Open two terminals:

```powershell
cd C:\Users\chloe\RescuFlow\user-web
npm run dev
```

```powershell
cd C:\Users\chloe\RescuFlow\admin-web
npm run dev
```

Use **http://127.0.0.1:5173/** for Citizen/Volunteer and **http://127.0.0.1:5173/admin/** for Admin. The user Vite server proxies `/admin` to the independently running Admin Vite app on port 5174. Use the same hostname and origin: opening Admin directly on 5174 creates a separate browser-storage scenario.

## Demonstrate the rescue workflow

1. Open public Home. Request rescue prompts for a Malaysian-format phone and the explicitly simulated code **123456**. New Citizen profile setup asks for full name only. Use fictional information.
2. Confirm the sample rescue location and submit the one-page form. The first new request is **RF-1024**. Open Track to see receipt and review progress.
3. Open Admin on the proxied `/admin/` URL. Choose development entry, open SOS Requests and review RF-1024. Original submission, representative analysis and priority presentation are separate. Sample analysis/failure controls are development-only. Approve the request.
4. Open Volunteer access in another tab. Use the local OTP flow. The existing approved scenario Volunteer is **V-018**, Daniel Lim. Missions and Map discover the same approved RF-1024. Accept it.
5. Start the journey. Citizen Track and Admin Missions update through storage events. Send text messages between the Citizen and assigned Volunteer. Admin can read without sending.
6. Additional assistance creates an Admin review event; it never assigns another Volunteer. Continue to arrival/assistance, then complete. Citizen history and Volunteer Activity retain the record; chat becomes read-only.

To review onboarding, select the new-Volunteer option, choose synthetic credential files, and submit. V-018 becomes pending in this local scenario, with mission routes restricted. Admin Volunteers can approve or reject the application. V-019 provides another pending application example. RescuFlow does not legally certify Volunteers.

Development persona/reset controls are behind `import.meta.env.DEV`. They are absent from production UI, and Admin development entry is disabled in production builds. Sessions are in memory and reset on refresh/hot reload; synthetic records persist in local browser storage. No authenticated identity is established by these controls.

## Implemented surfaces

- Citizen: public situation-led Home; Flood/Cases map; Call contact sheet; Alerts/details; OTP/profile setup; SOS/receipt; Track/history/details/timeline; assigned Volunteer and freshness; mission chat; drawer; Preparedness; Emergency Contacts; Profile; Settings; About.
- Volunteer: OTP/application/credential selection; pending/rejected/approved states; mission-first Home; searchable/filterable mission list; details/claim/active mission/progress; map; navigation handoff; chat; assistance escalation; activity; profile/settings/More.
- Admin: development entry; Overview; map-centred Live Operations with flood/weather and rescue views; SOS queue/review; Missions/detail; Volunteers/credential review; Alerts/details; Data Sources/detail/sync history; Activity; Settings.

## Code and replacement boundaries

- `dev-mocks/scenario.ts`: typed synthetic records, seed, provisional lifecycle policy, local transitions, public-safe case projection and Citizen-owned notification selection.
- `dev-mocks/service.ts`: `RescueService` snapshot/subscription/async command interface and local-storage adapter. Screens call through the provider, not direct storage operations. Both apps use the same seed and transitions.
- `dev-mocks/awareness.ts`: coherent illustrative observations, forecast, warning and shelter records with context and timestamps.
- `user-web/src/app/`, `pages/`, `components/` and `styles/`: routes/providers/layouts, individual screens, reused components and styles. See [the folder guide](Folder_Structure.md).
- `admin-web/src/`: separate Admin entry/application, reusing the common components and service boundary.
- The owner subsequently removed the old inactive React screens manually. The folder reorganisation preserves those deletions and the active experience. `/mobile` is untouched.

The model groups are not final Firestore collections. Replace the local adapter with authenticated services and feature-specific read projections as backend contracts are approved. Keep original SOS, analysis and priority records separate. Real Functions must validate ownership, eligibility, transitions and atomic mission claims. FastAPI/Gemini remains private server-to-server analysis, orchestrated after durable receipt. No frontend guard, projection or local transition is a security boundary.

The local adapter is last-write-wins across tabs. It does not implement concurrency guarantees. Development controls and local consistency checks cannot validate production mission locking. Browser storage contains the full synthetic scenario; do not enter real personal records or identity documents.

## Maps, timestamps and limitations

The current map is an interactive schematic fallback with selectable markers, zoom, layers, list alternative and contextual panels. It is not accurate cartography and is labelled accordingly. Existing Google Maps loader work remains preserved for later adapter integration. External Navigate opens ordinary Google Maps directions, never flood-safe routing.

Responder positions are explicit synthetic samples stored separately from mission progress. Their two-minute freshness window is illustrative, not an approved production policy. No background GPS, actual rescue ETA or operational location service is connected. Location request controls invoke browser geolocation only on user action; manual coordinates remain available.

Flood feeds, forecast, official warnings, shelters, source integration methods, source health and sync errors are illustrative. No provider access or terms have been verified. Source health distinguishes last check, last successful sync and actual source-data time. A parser failure does not imply safe flood conditions.

Credential selection stores filenames and displays a synthetic document representation. It does not upload or inspect the selected document. OTP sends no SMS. AI and priority are representative presentations, not live Gemini results or a final scoring engine. Notification preferences are local; push is not connected. General preparedness/contact content needs verification before public release.

## Verification commands

In `user-web`: `npm run build`, `npm run lint`, `npm test`. In `admin-web`: `npm run build`, `npm run lint`, `npm test` (the last runs the common experience/domain/Admin tests through the user app's test environment).

Run tests with isolation enabled: preserved legacy map tests use module mocks that interfere when workers share module state. The bundled Node runtime is an alternative if a machine's default Node cannot start Vitest workers.

Browser validation at phone widths is evidence of responsive layout only. Real Android/iOS permission, keyboard, file-picker, external-navigation and lifecycle testing remains necessary. No deployment or cloud resources were created.

## Verification evidence — 15 October 2026

The subsequent visual revision adds a shared solid-colour blue theme, white grouped cards, inset lists, accessible controls and factual progress timelines across Citizen, Volunteer and Admin. No gradients are used. The isolated suite passed **58 tests in 16 files**; both production builds and focused lint checks passed. After the final route-focus adjustment, the targeted app/timeline tests passed **4 tests in 2 files**. Browser review also checked Settings, assigned rescue tracking and Admin source panels; the chat composer now clears the fixed navigation. Backend integration remains unchanged.

- Both application `npm run build` commands passed, including TypeScript checks.
- The final isolated Vitest run passed **56 tests in 15 files**, using the bundled Node runtime. This includes preserved legacy tests plus the new scenario, public-entry/OTP-return and Admin review/source-health tests. Earlier worker-start failures were environment errors, not test passes.
- Lint passed across `user-web/src/experience`, `admin-web/src` and `prototype`; the application lint commands also passed after corrections.
- Browser workflow exercised: local OTP/profile → RF-1024 submission → separate Admin review/sample analysis/approval → V-018 acceptance → En route → two-way chat → assistance escalation/Admin acknowledgement → assistance in progress → completion → Citizen history and Admin mission record → read-only chat.
- Browser checks covered Citizen at 390px, Volunteer at 320px, desktop Admin, Call sheet, map selection/context panels and source-error details. No horizontal document overflow was reported on the checked phone screens. These are desktop browser viewports, not real-device certification.
- Independent source review found and prompted fixes for public-address projection, notification ownership, Admin map audiences, assigned coordinates, Volunteer identity consistency, the Admin alert link and idle-map freshness.

## Page-by-page native replacement — 15 October 2026

The owner approved a baseline commit followed by separate page commits. [The contribution record](Frontend_Page_Contributions.md) lists the actual sequence. Mobile pages now use the iOS system font stack, 34px main-tab titles, 17px compact detail navigation, inset grouped rows, segmented views, progress-first mission details, a Messages-style composer and full map panels. Admin retains its desktop rail, tables, diagnostics and read-only transcript. Source records, service commands and routes remain shared.

The complete isolated test run passed **62 tests in 17 files**. Both application production builds and focused lint checks passed. Browser inspections covered phone-sized mobile views and desktop Admin pages, including a separate localhost-origin new-Volunteer application with synthetic image filenames and pending operational-access denial. The main 127.0.0.1 scenario was not reset. Test images contain no identity evidence and the mock service stores filenames only. Real device, Firebase/security, upload validation and external-service verification remain pending.

After the final restricted-access layout, the focused navigation/timeline/mission-row checks passed **8 tests in 3 files**. The full-suite result above precedes that layout-only wrapper; its unchanged access condition was additionally exercised in the isolated browser flow.
