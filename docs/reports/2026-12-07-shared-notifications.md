# Shared notifications and iPhone preparation — 7 December 2026

> Deployment update: the owner subsequently approved the hosted rollout. The two migrations, sender and Firebase Hosting are now deployed; see [current verification and remaining phone/ingestion checks](2026-12-07-notification-hosted-rollout.md). The local-only statements below describe the earlier checkpoint.

## Implemented locally

- Shared authenticated event feed and per-device outbox. Durable chat insertion alerts the opposite authorised participant, new SOS alerts reviewers, approved cases alert eligible Volunteers, and mission progress alerts reviewers. Existing Citizen rescue/weather queues remain, with rejection updates and role-safe delivery.
- Citizen/Volunteer messages and activity, all-page badges/popups, safe chat/mission links, confirmed read acknowledgements and account-switch isolation. Initial history is silent; a slow poll cannot undo a confirmed read. Foreground presentation receipts are separate from browser delivery.
- Role-safe browser notification Settings for Citizen, approved Volunteer and trusted Admin. Admin selects its notification town explicitly. On/Off reflects confirmed saves; sign-out removes the browser subscription.
- Validated measured-station episodes: station-specific JPS Water Warning/Danger thresholds; app rainfall categories 11–30 mm/hour Warning, above 30 Danger; observations younger than 30 minutes within 30 km of the subscribed town centre. Distance is approximate town-centre distance, not continuous GPS.
- Opt-in server-only manual refresh ingestion. Only successfully saved fresh readings are forwarded; partial failures retain original data/times. Episodes deduplicate refreshes; returning to a town revives only undelivered current alerts without resetting attempts or resending delivered ones.
- Existing sender/worker extended with privacy-safe text, Warning/Danger icons, expiry, stable tags, role/recipient eligibility rechecks, receipts and safe same-origin routes. Raw messages, contacts and precise victim coordinates are excluded from OS banners.
- Safari manifest/Apple icons using existing SOS artwork, ordered User/Admin Firebase Hosting rewrites and a guarded build assembler. No private offline caching. Firebase Hosting serves the HTTPS website; Firebase Auth, Supabase and the AI worker retain their existing responsibilities.

## Actual verification

- Isolated PostgreSQL/PGlite: relevant legacy migrations plus both new migrations applied; base and monitoring rollback suites passed, with no retained synthetic fixtures. Checks cover role/recipient/ownership restrictions, controlled Firebase claims, direct API denial, chat dedup, read ownership, revocation, device role/town changes, source identities, threshold/freshness boundaries, episode rearming, leases and receipts. Harness JWT/schema extensions are controlled; this is not hosted Firebase-token acceptance.
- 102 focused Vitest checks passed; final shared-provider/Admin fallback rerun: 10 passed. Additional Settings/weather-sync focused runs passed. Covers worker, subscription Settings, weather sync, shared feed/data, rescue communication, app shell and Admin review.
- Final shared data/provider suite after the read-failure and shared-presentation regressions: 11 passed. Final User/Admin production builds and Hosting assembly passed again after the last source change.
- 25 Node refresh/bridge tests and 17 sender/actual Edge-entry tests passed. Edge entry uses fake database/provider adapters because Deno is unavailable. No external sends.
- Four Hosting assembly/configuration/icon tests passed. Both real production builds passed; existing large-bundle warnings remain. `.hosting-site` assembles both apps. Fixed an existing unsupported Testing Library `exact` option using an anchored accessible-name expression so User TypeScript build passes.
- Controlled Chromium phone emulation: Citizen/Volunteer 390 px, Admin 320 px, no horizontal overflow, 44 px action targets, correct links, incoming popup and confirmed Mark read. Reduced motion enabled. Normal Guest Settings keeps signed-out push disabled with an honest sign-in state. These are not signed-in Safari/Windows or real-phone delivery results.

## Local previews

- [Citizen](http://127.0.0.1:5173/dev/preview/notifications?role=citizen)
- [Volunteer](http://127.0.0.1:5173/dev/preview/notifications?role=volunteer)
- [Admin](http://127.0.0.1:5173/dev/preview/notifications?role=admin)

These development-only controlled previews send no real message/SOS/provider request. Normal shared feeds require hosted migrations; unavailable states remain before activation.

## Pending hosted activation and real phone

**No hosted migration, function deployment, Hosting deployment, external notification or paid AI call occurred.** Existing hosted Citizen delivery was not replaced.

1. Check hosted prerequisites, then apply only `202612070001_app_notifications.sql` and `202612070002_monitoring_notifications.sql` after approval; leave unrelated migrations alone.
2. Deploy updated existing `citizen-push` and activate `APP_NOTIFICATION_PUSH_ENABLED=true`, preserving its existing sender schedule/secrets. Provider acknowledgement means accepted for delivery, not an observed banner.
3. Enable `MONITORING_NOTIFICATION_SYNC_ENABLED=true` on the authorised trusted manual refresh process with server-only Supabase credentials. No recurring JPS collection is enabled.
4. Read-only Firebase discovery confirmed project/site `rescuflow`, existing target `https://rescuflow.web.app`. This build is not deployed. Approve Hosting-only deployment and exact Firebase Auth domains, Maps referrers and Supabase access/registration origin configuration.
5. Static Hosting cannot run local `/api/monitoring/*` or PPS middleware. A hosted refresh endpoint must be implemented/approved or refresh shown unavailable on the phone; the bundle itself does not provide that server.
6. On iPhone/iPad Safari: approved HTTPS URL → Share → Add to Home Screen → launch installed app → sign in → enable notifications with a tap. Observe both chat directions, rescue stages, official warnings and qualifying fresh measured alerts with app open/background/closed; verify click-through, sign-out, account switch and permission denial. Record OS/browser and actual receipts.

See [PWA preparation](../PWA_HOSTING.md). No offline rescue, continuous background GPS, native push parity or guaranteed OS banner is implied.

## Focused local commits

| Commit | Verified increment |
| --- | --- |
| `b1fb05c` | Role-safe database events/outbox and rollback harness |
| `6bae952` | Measured monitoring episodes and trusted manual refresh bridge |
| `0e7e7c7` | Browser sender/service worker, including existing expiry regression |
| `62e8c8c` | Citizen/Volunteer/Admin push preferences |
| `01079cb` | Shared app feed, chat read state, Admin integration and controlled previews |
| `4c2f398` | Safari/PWA and Firebase Hosting preparation |
| `f7d1cd4` | Existing Admin test typing/build blocker |

Unrelated PPS/AI, map styling, shelter data and other pre-existing working-tree edits were left uncommitted. Existing notification fallback components were reused and verified rather than replaced.
