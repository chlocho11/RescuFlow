# RescuFlow notification implementation checklist

## Local checkpoint — 7 December 2026

- [x] Shared recipient/outbox, role subscriptions, chat/mission/reviewer triggers and measured-station ingestion implemented; isolated PostgreSQL rollback suites passed.
- [x] Shared app feed/badges/popups, confirmed read state, role Settings and Admin integration implemented; focused checks and both production builds passed.
- [x] Existing sender/worker extended and controlled tests passed. Hosted generic path remains default-off.
- [x] Safari manifest/icons and Firebase Hosting assembly prepared using existing artwork. Owner selected iPhone/iPad Safari and Firebase Hosting.
- [x] Owner approved; applied only the two new hosted migrations and activated/deployed the updated existing sender on 7 December. Existing schedule/credentials preserved.
- [ ] Activate trusted monitoring ingestion; no recurring JPS collection enabled.
- [x] Owner approved Hosting deployment/origins; deployed and HTTPS-verified on 7 December. Local-only refresh actions are disabled on static Hosting; a hosted refresh endpoint remains pending.
- [x] Owner confirmed iPhone Home Screen install and notifications On; hosted read-only check verified one Apple Citizen subscription and saved town Subang Jaya. Incoming banner/click-through remains unverified.
- [ ] Observe signed-in Windows and installed-iPhone receipt/click-through, chat both directions, qualifying measured alerts, role/account switching and denied permission.

Actual checks and limits: [7 December report](reports/2026-12-07-shared-notifications.md). Historical phases below remain end-to-end pending unless explicitly recorded; local code does not establish deployed acceptance.

Hosted status and iPhone next steps: [approved rollout report](reports/2026-12-07-notification-hosted-rollout.md). Real-device enrolment/receipt and fresh monitored-source ingestion are still open.

Updated 1 December 2026. Owner's selected target: standards-based Web Push for browser/PWA delivery, extended from Citizen to Volunteer and Admin. This is an implementation checklist, not a claim that three-role push is enabled. Check an item only after its entry point and delivery state have been verified. Preserve existing Citizen subscriptions and sender jobs while extending them.

## Delivery model

- [ ] Use Supabase as the source of notification events and recipient eligibility. Use one event ID per confirmed change, with separate delivery records for each recipient device. A sender never receives an incoming-message notification for their own message.
- [ ] Extend the existing standards Web Push service worker, VAPID subscription flow, and trusted sender to Citizen, Volunteer, and Admin. Register subscriptions under the authenticated Firebase UID only after trusted eligibility checks. Keep Supabase as the application event source and Firebase Authentication as identity. Use Supabase Realtime or confirmed event reads for foreground delivery; Web Push supplements them when the page is closed.
- [ ] Use the same event payload to update the in-app Alerts feed, unread count, foreground popup, and browser push. Store a safe title, event type, reference, recipient UID, event time, and allowed destination. Keep raw SOS, full message text, precise location, IC, and phone out of push payloads.
- [ ] In the foreground, play the owner-provided **Mixkit “Correct answer tone”** (`C:/Users/chloe/Downloads/mixkit-correct-answer-tone-2870.wav`) only once for a newly received event. Keep a visible popup and Alerts record when browser audio playback is blocked. Confirm redistribution terms before copying the audio into the app or repository; record the approved packaging decision. Do not put audio bytes in a notification payload.
- [ ] For closed-tab push, use the device's notification sound and settings. Do not claim that the web app can set a custom OS notification sound. Respect muted devices, browser permission, Focus/Do Not Disturb, and user notification preferences.

## Event and recipient matrix

| Event | Citizen | Volunteer | Admin |
| --- | --- | --- | --- |
| New SOS submitted | Receipt in Track | None until Admin approval | New review item |
| Admin approves or rejects SOS | Status update for case owner | Newly approved available case for eligible Volunteers | Recorded action, no self-alert |
| Volunteer accepts case | Assignment update for case owner | Confirmation for assignee; unavailable state for another Volunteer viewing it | Assignment update |
| Volunteer changes mission stage | Track update for case owner | Updated mission state for assignee | Rescue progress update |
| Citizen or Volunteer sends a chat message | Recipient if Citizen | Recipient if Volunteer | Admin only if Admin is an authorised participant |
| Official warning or qualifying rain advisory | Selected or favourite town according to saved preference | Selected operational town according to saved preference | Warning feed for configured Admin coverage |

- [ ] Confirm each event's recipient query and link destination at the trusted server boundary. No client-side role or case ID may grant notification access.
- [ ] Decide which Admin actions should notify other Admin reviewers, and suppress self-generated duplicates.
- [ ] Keep rescue updates grouped by case in Alerts. Put urgent warnings first, then active rescue updates, then older history. Show source and timestamps for weather information.

## Phase 1 — Audit and shared contracts

- [ ] Inspect the current Citizen push migration, Edge Function, service worker, settings, weather town sync, and rescue event feed. Record what is implemented locally, hosted, and device-tested.
- [ ] Inspect Volunteer missions, chat, and Admin SOS/alerts data sources. Identify confirmed database events for each row in the matrix.
- [ ] Define a versioned notification event contract, safe payload, deduplication key, recipient UID, per-device delivery state, and expiry. Reuse the existing schema and worker where possible.
- [ ] Define one read/acknowledgement state per account and event, with an explicit rule for what opening Track, a mission, a warning, or chat marks read.
- [ ] Inventory existing VAPID configuration, service-worker scope, user-web and admin-web deployment origins, and sender credentials. Keep VAPID private key server-side, out of `VITE_*`, the browser, and source control. Record missing configuration as a deployment blocker rather than guessing values.
- [ ] Map each confirmed event to one stable event ID and a recipient set. The database transaction writes the event and recipient/outbox rows; a sender processes them after commit. Keep delivery state separate from the case or chat state.

## Phase 2 — In-app delivery while the app is open

- [ ] Citizen receives confirmed SOS status changes and authorised messages across accounts and devices, with popup, tone, unread count, Alerts entry, and correct Track/chat link.
- [ ] Volunteer receives newly approved cases, assignment or progress changes, authorised messages, and warnings, with the same popup, tone, unread count, Alerts entry, and correct mission/chat link.
- [ ] Admin receives newly submitted SOS, assignments or progress, and configured warnings through the same feed and popup style, with links to the exact review or operations view.
- [ ] Ensure the notification appears once per event even when polling, Realtime, focus/resume, reconnect, or a second tab reports the same change. Do not play sound on initial history loading.
- [ ] Keep foreground updates usable when the sound is blocked. Let each role turn in-app sound on or off and save the confirmed preference.
- [ ] Show loading, unavailable, retry, and permission states without creating sample events in the normal app.
- [ ] Subscribe to authorised Supabase Realtime/polling events in each app and merge them by event ID. The in-app feed remains usable when browser push permission is denied or push is unavailable; never depend on push as the only source of app state.

## Phase 3 — Web Push and PWA when the app is closed

- [ ] Register a Push API subscription for each supported browser installation after a user gesture grants notification permission. Save endpoint and keys, Firebase UID, role eligibility, origin, scope, timestamps, and enabled state through a trusted command. A browser installation may have one active account owner. Delete or disable its prior subscription on sign-out and account switch, then verify server-side recipient access before sending.
- [ ] Add a user-triggered browser permission and notification toggle for each role. Save the confirmed subscription and preferred weather town or Admin coverage. Show unsupported, denied, saving, on, off, and retry states.
- [ ] Send Web Push through a trusted server/worker only. Claim queued events with bounded concurrency, stable deduplication IDs, expiry, retries, delivery receipts, and cleanup of invalid subscriptions. A successful push-service response means accepted for delivery, not observed on the phone.
- [ ] Route clicks to the recipient's authorised same-origin screen. Recheck authentication and case ownership after opening. Do not put sensitive facts in the push body or URL.
- [ ] Avoid duplicate visible alerts when multiple tabs are open, while allowing each of the account's subscribed devices to receive its own push.
- [ ] Confirm HTTPS deployment, service-worker scope, manifest, icons, and Add to Home Screen behaviour for both user-web and admin-web origins. On iPhone/iPad, test the installed Home Screen web app after permission is requested by a user action. Do not claim closed-app delivery until observed on the target device.
- [ ] Extend the existing Citizen subscription schema and sender deliberately for other roles, or add compatible shared tables and migrate subscribers without dropping them. Deduplicate by event ID during any transition.

## Phase 4 — Automated verification

- [ ] Test the recipient matrix at the database/command boundary for ownership, approval, rejection, account switching, revoked eligibility, and unauthorised access.
- [ ] Test sender retries, duplicate events, queue claims, expired events, invalid subscriptions, and failed sends without duplicate or missing deliveries.
- [ ] Test foreground app events, popup dismissal, sound preference, unread/read state, keyboard access, reduced motion, and links for all three roles.
- [ ] Test message direction with two distinct accounts. Verify the sender does not receive an incoming alert and the recipient sees the new message without manually refreshing.
- [ ] Test subscription replacement, expired/revoked endpoints, two accounts on one browser, two devices for one account, role changes, permission denial, duplicate foreground/background handling, and stale service-worker versions.
- [ ] Run type/build/lint and focused interface tests for Citizen, Volunteer, Admin, the service worker, and the sender. Record exact results and limits in `docs/RESCUE_FLOW_CHECKLIST.md`.

## Phase 5 — Deployed device acceptance

- [ ] Use at least two separate phones and two separate accounts. Verify Citizen ↔ Volunteer chat in both directions with each app open, in the background, and closed.
- [ ] Test Chrome on Android/desktop and an installed Home Screen PWA on iPhone Safari. Record OS version, browser version, permission, subscription state, and actual receipt time for each run.
- [ ] Test a separate Admin account and device receiving a new SOS and mission change while the page is open and closed.
- [ ] Test Volunteer receiving an approved case and Citizen receiving assignment/progress. Use clearly labelled test cases, then report records left behind.
- [ ] Test offline/reconnect, duplicate tabs, sign-out/sign-in on the same device, account switch, denied permission, silent mode, and a muted or blocked audio context.
- [ ] Mark each channel complete only after its real cross-device receipt and click-through have been observed. Keep implementation, local simulation, hosted sender setup, and real-phone evidence distinct.

## Current status before three-role Web Push extension

- Citizen has in-app rescue and weather notices and an existing standards Web Push implementation. Historical Windows receipts are recorded; fresh closed-tab and real-phone acceptance remain open.
- Volunteer has local in-app mission and warning popups. Volunteer browser push and message notifications remain open.
- Admin has a local incoming-SOS popup and dropdown. Admin browser push, mission/warning coverage, and message notifications remain open.
- The owner supplied the selected “Correct answer tone” locally. It has not replaced `user-web/public/notification.wav`; redistribution terms require a packaging decision before copying it into this repository.

## Technical references

## Implementation checkpoint — 1 December 2026

- Completed locally: service worker rejects expired or malformed-expiry SOS notifications as well as weather notifications. Legacy SOS payloads without expiry remain compatible.
- Verified: `npx vitest run src/lib/citizenPushWorker.test.ts` — 7 tests passed. This is controlled worker verification, not phone delivery evidence.
- Resume at Phase 1: inspect recipient queries and existing rescue/chat/weather event schemas, then implement the shared three-role event/outbox contract before extending senders and UI consumers.
- Remaining: Volunteer/Admin push, chat notifications, shared preferences/deduplication, supplied sound integration, and deployed multi-device acceptance. None are marked complete by the worker test.
- Manual/deployment steps remain pending: hosted migration/sender approval, notification permission on devices, and Android/iPhone receipt tests. No deployment or external notification was sent in this checkpoint.

### Reference links

- [MDN Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) describes browser subscriptions and service-worker delivery.
- [Firebase foreground and background handling](https://firebase.google.com/docs/cloud-messaging/web/receive-messages) separates page and service-worker delivery.
- [WebKit Web Push on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) describes the Home Screen installation and permission requirement.
- [Web notification options](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/showNotification) lists device-controlled sound behaviour.
