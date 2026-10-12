# RescuFlow user web

Mobile-first Citizen and Volunteer application using React, Vite and TypeScript.
The approved product guidance is in ../AGENTS.md, ../DESIGN.md and the v3 handover.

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

No Firebase or other backend is configured. No real SMS, OTP verification,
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
