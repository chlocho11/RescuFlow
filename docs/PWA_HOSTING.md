# iPhone / iPad Safari and Firebase Hosting preparation

Published on 7 December 2026 at **[https://rescuflow.web.app](https://rescuflow.web.app)** after owner approval. User/Admin routes, sender, origins, worker and install assets verified. **Real-phone enrolment and closed-app receipt remain unverified.** See [hosted rollout evidence and remaining ingestion work](reports/2026-12-07-notification-hosted-rollout.md).

## What is prepared

- `user-web/public/manifest.webmanifest`: same-origin `/` start URL and scope, standalone display.
- Existing `quick-access-icons/sos.png` reused for 192/512 PNG icons and the 180px Apple touch icon. The original orange SOS artwork is unchanged; resized and centred on the app's light background. This is an interim app icon using approved existing artwork, not a new logo.
- User HTML links the manifest and Apple touch icon and supplies standalone Apple metadata.
- Existing `/citizen-push-worker.js` remains the single push worker. It does not cache rescue records, chat, private API responses or provide offline rescue operation.
- `scripts/build-hosting.mjs` assembles **already built** User files at the origin root and Admin files below `/admin/` into `.hosting-site/`. It rejects environment/credential files and symbolic links, validates required build files before replacing an existing output, and never deploys or collects data.
- `firebase.json` retains legacy Functions, Firestore, Storage and emulator configuration. Hosting rewrites `/admin` and `/admin/**` before the User SPA fallback. Worker and manifest responses use `no-store`.

## Local preparation commands

Run from the repository root. These commands build and assemble files only:

```powershell
npm --prefix user-web run build
npm --prefix admin-web run build
node scripts/build-hosting.mjs
node --test scripts/build-hosting.test.mjs
```

The assembly tests use temporary synthetic build folders; they do not call external providers or send notifications. The lead separately verifies real production builds. Check `.hosting-site/index.html`, `.hosting-site/admin/index.html`, the root worker, manifest and icons before requesting deployment approval.

## Deferred deployment and origin checks

No `.firebaserc` is assumed and no default project is silently selected. Confirm the intended Firebase project/site and final HTTPS hostname first. After separate owner approval, deploy **Hosting only**, with an explicit project flag; do not run an unrestricted Firebase deployment that also changes legacy functions or rules.

| Boundary | Required review before phone testing |
| --- | --- |
| Firebase Hosting | Confirm project/site, preview channel or production choice and quota/cost status. Review the exact assembled files and ordered rewrites. Verify `/`, `/map`, `/chat/<authorised-case>`, `/admin`, `/admin/sos/<authorised-case>`, worker, manifest and icons over HTTPS. |
| Firebase Authentication | Verify the chosen Hosting domain under Authentication → Settings → Authorised domains. Preserve current Firebase project and sign-in methods. Check Google popup/redirect behaviour from Safari and the installed app; email/password, reset and verification links need normal testing too. |
| Google Maps browser key | Add only the chosen HTTPS Hosting referrer(s), such as `https://<site>.web.app/*` and any actually used `firebaseapp.com` or custom domain. Preserve API and existing local referrer restrictions. Never remove restrictions to make a test pass. |
| Supabase Firebase access | `supabase/functions/firebase-access/index.ts` uses the server-side `ALLOWED_ORIGINS` setting; add the exact Hosting origin while retaining authorised local origins. `registration/index.ts` has its own `ALLOWED_ORIGINS` setting and must be reviewed separately. Redeploy only the approved functions if their deployed configuration requires changes. |
| Supabase database / Storage | Continue using Firebase tokens and existing ownership/RLS. Verify authenticated RPC, Realtime and private upload/download flows from the final origin. This app does not use Supabase Auth redirects, so do not change unrelated Supabase Auth redirect settings as a substitute for Firebase configuration. |
| Public web configuration | Build with the existing Firebase web configuration, restricted Maps key, Supabase publishable URL/key and VAPID public key. Never add service-role, VAPID private, Cloud Run or OpenAI secrets to `VITE_*`, assets or Hosting. |
| Browser sender | Shared push still requires the two reviewed migrations, updated existing sender and explicit `APP_NOTIFICATION_PUSH_ENABLED=true` activation. Local tests alone do not activate it. Preserve legacy SOS/weather delivery. |
| Measured-source ingestion | The server-only bridge additionally requires explicit `MONITORING_NOTIFICATION_SYNC_ENABLED=true` and server-only Supabase credentials on the authorised refresh server. JPS retrieval remains manual/pilot scope. Static Hosting cannot run this Node middleware or ingest new snapshots itself. |

## Hosted refresh gap: do not claim these work from static Hosting

`scripts/jps-refresh-server.mjs` serves `/api/monitoring/refresh` only inside the local Vite server and deliberately allows loopback hosts only. The build exports validated **public** JPS snapshots under `/data/`; it does not create an HTTPS refresh API. `scripts/pps-service.mjs` likewise supplies local `/api/pps/recommend` and `/api/pps/refresh` handlers. Firebase Hosting rewrites do not turn those middleware handlers into deployed functions.

Before enabling refresh on the phone, approve and implement an appropriate authenticated/bounded hosted endpoint or explicitly show it unavailable. Do not proxy arbitrary requests, expose a service-role key, enable automatic JPS scraping, add provider spending, or present bundled snapshots as newly fetched observations. Existing Supabase-hosted forecast/warning endpoints are separate and should be verified independently.

## Real-device acceptance, still pending

1. Open the approved HTTPS site in iPhone/iPad **Safari**. Verify Home, Map and normal sign-in before installation.
2. Use **Share → Add to Home Screen**, then launch RescuFlow from its icon. Confirm the icon, app name and standalone layout. On a supported iOS/iPadOS version, enable notifications through the app Settings using an explicit tap.
3. Confirm selected notification town and successful server registration. A granted browser permission alone is insufficient. Keep in-app notifications usable when permission is denied.
4. Use clearly labelled synthetic records to observe an incoming chat, rescue status, official warning and fresh measured Warning/Danger where each source is actually available. Verify recipient/role, no raw chat text in banners, no outgoing-message alert, correct destination and sign-in/ownership checks.
5. Observe banners in the installed app, in the background and with its window closed. Record exact OS/browser and whether delivery was **actually seen**. Push-service acknowledgements alone do not pass this check. Check device notification permissions and Focus settings when a banner is absent.
6. Sign out, switch accounts and roles, return to the app, change towns and deny permission. Confirm no previous-account/private activity leaks and the in-app feed remains usable.

No phone acceptance, offline guarantee, continuous background location or native push parity is implied by these static files.
