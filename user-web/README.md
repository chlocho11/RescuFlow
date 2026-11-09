# RescuFlow user web

Mobile-first Citizen and Volunteer application using React, Vite and TypeScript.
The approved product guidance is in ../AGENTS.md, ../DESIGN.md and the v3 handover.

## Confirmed migration direction — 4 November 2026

Firebase Authentication stays. The active registration adapter now uses Supabase
PostgreSQL, private Storage and Edge Functions/database transactions. Existing
registration data/files were migrated and verified; Firebase originals are retained
for rollback. `onboardingFirebase.ts` is an unused historical adapter, not an active
fallback. New Supabase writes require reconciliation before any rollback. See
`../supabase/README.md` for implementation, tests and remaining scope. Browser
OAuth/email/mobile acceptance remains pending; live SDK and SQL checks passed.
Billing and old cloud resource deletion remain unchanged. Realtime subscriptions,
Admin approval and operational SOS/mission commands are separate increments.

## Local Klang river snapshot

With Docker running, start local Supabase from the repository root and import
the verified 9 November snapshot once:

```powershell
npx.cmd supabase start
npx.cmd supabase db query --file supabase/local/klang-river-snapshot.sql
```

The import contains four rows for three gauges. Kg. Lombong's 21:45 MYT
observation is missing, and its 21:30 MYT value of 1.02 m is a separate row.
The primary key keeps repeated imports from duplicating observations.

Add the local stack's **publishable** key as `VITE_LOCAL_JPS_PUBLISHABLE_KEY`
in `user-web/.env.local`, then start the user web dev server and open
`http://127.0.0.1:5173/map?area=Klang&category=station`. The normal **Water
level** layer reads the saved stations from Supabase on `127.0.0.1:54321`
and replaces the sample water-level pins when the local key is configured.
The Flood warnings tab links separately to the official JPS page, and the
import contains river observations only.

Open **Water level** and select a station to see the observation time and
level. The map labels a measured value **stale** if the JPS observation is
at least 30 minutes old when the map loads. A missing observation is shown
separately from the last available value.

## Historical Firebase registration persistence — 27 October 2026

The current source connects verified Firebase accounts to private Citizen profiles
and pending Volunteer applications through callable Functions. Volunteer uploads
are PDF/JPEG/PNG, up to 5 MiB each. Saved records load from Firestore after login;
IC data is not persisted to browser disk. Google and email/password sign-in remain
the approved authentication methods. Phone numbers are unverified contact details.

The registration backend and rules are deployed to `rescuflow`. Live SDK checks
passed for Citizen save/reload and Volunteer uploads/pending status/private access;
their disposable data was removed. Browser OAuth/email and mobile acceptance
remain to be checked. See
`../functions/README.md` for rules, schema, emulator checks and deployment steps.
Approval, Volunteer IDs and operational SOS/mission actions remain unconnected.
The older authentication notes below describe the earlier integration stage.

## Current authentication — 25 October 2026

`/login` and `/volunteer/login` now use real Firebase Google popup sign-in against
the `rescuflow` project. `/account` and `/volunteer/account` display the name and
email reported by Firebase. `GoogleProvider` observes Firebase auth restoration
and calls Firebase sign-out; it cannot create a synthetic authenticated session.
Google account control does not verify contact phone numbers or Volunteer approval.
Private scenario workflows are blocked for real users until profiles, storage,
rules and trusted commands are implemented. Admin retains its separate preview.

Enable Google in Firebase Authentication, select a support email, and authorise
`localhost` in Authentication Settings. Use `http://localhost:5173/login` for local
testing. Allow sign-in popups. No Firebase emulator is needed for Google sign-in.
Never enter a Google password into RescuFlow; complete Google's own sign-in window.
Popup cancellation, blocking, network, provider and domain failures are displayed.
Firebase's browser-local persistence restores sign-in after refresh, subject to
browser storage availability. Real mobile/browser popup behaviour still needs testing.

Manual acceptance: sign in, confirm the account page and the same UID in Firebase
Console Authentication Users, refresh, sign out, and confirm restricted URLs
return to login. A real Google account sign-in must be completed by the owner;
unit tests mock the provider and cannot establish OAuth success.

The route table and phone-preview notes below describe historical frontend work
and are superseded by this section for authentication. The development phone
emulator remains isolated and is not the current product login.

## Run and check

Use Node 24 LTS and npm. From this folder:

```powershell
npm install
npm run dev -- --host 127.0.0.1 --port 5176
npm run build
npm run lint
npm test
```

Build includes TypeScript project checks. Vitest uses one thread worker because
fork workers timed out in the development environment. Fonts are served locally
from public/fonts with their SIL OFL licence.

## Implemented routes

| Route | Purpose |
| --- | --- |
| / | Citizen-first role selection |
| /citizen/login | Local phone/code preview |
| /volunteer/login | Same phone/code preview with Volunteer accent |
| /citizen/home | Home, Request rescue action, honest data placeholders |
| /citizen/sos | Documented SOS fields and local validation |
| /citizen/request | In-memory request summary; not backend receipt |
| /volunteer/apply | Fictional profile and document filename selection |
| /volunteer/home | Restricted or approved-example Volunteer Home |

Map, account and Volunteer mission-operation destinations explain that they are
not implemented. Unknown routes have a recovery action.

## Demo boundaries

### Local phone authentication test

With the Firebase CLI installed, run from the repository root:

```powershell
firebase emulators:start --only auth --project demo-rescuflow
```

In another terminal, run `npm run dev` from `user-web`, then open
`http://127.0.0.1:5173/dev/phone-auth`. Use a fictional international number,
such as `+16505553434`. Read the generated verification code from the emulator
terminal or `http://127.0.0.1:4000/auth`. Test an incorrect code, a correct code,
refresh, requesting a new code, and signing out.

This development-only route uses a separate Firebase app connected exclusively
to the local `demo-rescuflow` Authentication emulator. It sends no SMS and never
falls back to live authentication. Console-configured test numbers/codes do not
apply to the emulator. Accounts are local and reset when the emulator restarts.
It does not create a product role session, profile, approval or mission access.
The emulator does not affect the live Google login routes.
The test route and its Firebase code are excluded from production builds.
Real SMS, reCAPTCHA and deployed-domain behaviour remain unverified.

The product preview routes have no connected backend. No real SMS verification,
account creation, uploads, SOS persistence, approval, Volunteer ID generation,
mission acceptance, priority scoring, maps, geolocation, notifications or live
flood/weather data exists.

Use fictional information. Phone entry accepts a plausible Malaysian number;
no request leaves the browser. Code 123456 is a development example only, not
a production OTP length/policy. Wrong codes show an explicit demo error.

Completing the phone preview creates only an in-memory role session. Direct
post-auth URLs require that preview, and refresh clears it. DemoAccess is a
navigation demonstration, not a security boundary.

Volunteer application filenames are shown without reading/uploading content.
The pending preview does not create an application. A labelled scenario selector
shows pending, approved and rejected examples; it does not grant actual approval.
Only the approved example displays illustrative missions; none can be claimed.

SOS preview state is local to App and is not a database schema. Urgency is the
user's reported assessment, not a calculated priority. No location is captured.
The result distinguishes future receipt, processing/admin review and volunteer
acceptance, and explicitly says none took place. Refresh loses the preview.

## Structure

- src/App.tsx: routes and the small amount of in-memory demo state.
- src/features/auth: role selection and shared phone UI.
- src/features/citizen: Home, SOS form and request preview.
- src/features/volunteer: application and approval-dependent Home examples.
- src/shared: Page, navigation, demo notice/access and unavailable destination.
- src/index.css: approved tokens, typography and responsive component treatment.
- src/test/setup.ts: UI test cleanup and browser-test setup.

Automated tests cover role routing, unknown/direct routes, phone/code validation,
local SOS validation and pending/rejected mission restrictions. Browser phone
viewport checks supplement them; real mobile device testing remains necessary
before production. Semantic error/border colours are implementation tokens,
not final priority categories. Historical ../mobile is untouched.
