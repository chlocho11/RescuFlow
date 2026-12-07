# Hosted notification rollout and iPhone website — 7 December 2026

Owner approved the two notification migrations, sender activation and Firebase Hosting deployment in this chat. This report supersedes the initial local-only status in [the implementation report](2026-12-07-shared-notifications.md).

## Deployed and verified

- Supabase project `hakzfybequdjnkczexhy`: applied only `202612070001_app_notifications` and `202612070002_monitoring_notifications`. Hosted history increased from 25 to 27 versions; unrelated migrations stayed unapplied. Both reviewed source hashes match recorded history. The deployment helper initially escaped `$$` inside the first history string; actual DDL was unaffected. Retained that original history statement and appended the exact reviewed source in the same version. Three offline regression tests now cover dollar quoting, comment-prefixed transactions, exact-history skips and the bounded correction.
- First migration SHA-256: `5d302b9d3e0061fd8df30c45dc986d28d71131dead7b23fa1d248fae242f5411`.
- Second migration SHA-256: `1eeafc8949fe59e69e43cf1366b2f8c219d20fe73e14633af9ff3ef934bbd391`.
- Deployed only the updated `citizen-push` Edge sender and set `APP_NOTIFICATION_PUSH_ENABLED=true`. Its existing `citizen-push` schedule remains active every minute. VAPID keys, worker credential and existing subscriptions were preserved.
- Verified 373 station identities and 92 towns are seeded; anonymous reads of events/deliveries/feed return 401, and trusted table metadata read returns 200. At activation there were zero shared events, deliveries and measured observations. No synthetic SOS, chat message or external test notification was created by this rollout.
- Preserved the existing origin list and added the two exact Hosting origins. Both `firebase-access` and `registration` now return 204 with `Access-Control-Allow-Origin: https://rescuflow.web.app`. Firebase Auth already authorises `rescuflow.web.app` and `rescuflow.firebaseapp.com`.
- Matched the configured Maps browser key in memory and added only those Hosting referrers. Existing localhost referrers and Maps/Geocoding API restrictions remain.
- Published User and Admin to **[https://rescuflow.web.app](https://rescuflow.web.app)**. Final Hosting version: `projects/228422192839/sites/rescuflow/versions/c8b6ceb8575eb88a`. Earlier initial release: `737c96b36ff6de89`. Firebase deployment used `--only hosting`; legacy Firebase Functions/rules/storage were not deployed or changed.
- Live `/`, `/settings` and `/admin/sos` return 200 and exactly match the assembled build. Referenced User/Admin assets load. SPA routes revalidate (`no-cache, max-age=0`); hashed assets use immutable caching. Manifest and root worker use no-store. The root worker bytes match the local build and its allowed scope is `/`. Manifest, 192/512 icons and 180px Apple icon validated over HTTPS.
- Hosted Chromium phone-width check: Home and Map at 390 px have no horizontal overflow; Google map rendered without a Maps console error. Admin normal route shows protected sign-in. This does not establish signed-in Admin acceptance on the phone.

## Phone-specific fixes in this rollout

Static Hosting cannot execute the existing local Vite monitoring/PPS middleware. Production manual refresh helpers now reject before HTTP; Home pull-to-refresh is disabled and Map/PPS refresh icons show disabled **Refresh unavailable** accessible hints. The saved, dated observations remain visible. Local development refresh is retained. No readings were relabelled as fresh and no automatic JPS collection was enabled.

Existing uncommitted Map/Home/PPS work was preserved. Committed only this increment's tracked guard hunks; the already-untracked PPS implementation and its small guard edits remain in the owner's working tree. The published bundle reflects the reviewed current working app, including that existing PPS feature; this rollout does not commit or independently approve its unrelated AI work.

Verified locally: 31 focused refresh/Map/PPS checks, five Hosting tests, three migration-helper regressions, 17 sender tests and both production builds passed. The isolated PostgreSQL base/monitoring rollback suites passed again. Preflight scanned the assembled 78-file bundle for environment files, credentials, private-key/OpenAI/service-role secret patterns and symlinks; none were found. Public Firebase/Maps/Supabase/VAPID configuration remains intentional.

## Still pending — do not claim these passed

- **Actual iPhone notification receipt.** Owner confirmed Home Screen installation and notification setting **On**. Read-only hosted verification found one Apple push registration for Citizen with saved town **Subang Jaya**, and two active assigned chats available for the registered Citizen. No endpoint, keys, UID or message contents were printed. Installed-app enrolment is confirmed; an observed incoming OS banner is still pending.
- Verify a newly sent authorised chat in both directions, OS banner with the installed app open/background/closed, click-through, correct role/case, read state, account switch and sign-out on the physical device. A scheduler, deployment or provider acknowledgement alone is not device acceptance.
- **Fresh measured-source ingestion is not activated.** The event engine is hosted, but no fresh readings were ingested. Current bundled station observations are older than the 30-minute eligibility window; they correctly do not generate Warning/Danger pushes. The opt-in trusted manual refresh bridge remains a separate activation/connection step. A hosted refresh endpoint and recurring retrieval are not created by Firebase Hosting and remain outside this approved deployment.
- Official warning pushes require a saved supported town and a current applicable warning. Forecast advisories remain distinct from measured observations and official bulletins.

No paid AI calls, new billing subscription, credential rotation, pushes to Git or changes to the AI budget were made. The website uses existing authorised hosted services. Next: complete iPhone install/enrolment, inspect the saved device registration without exposing its endpoint, then observe a real authorised incoming chat; afterwards connect the fresh monitoring ingestion path.

## Local commits for this increment

- `8427009` — guarded deployment, origin/Maps audit tools and migration regression tests.
- `b83d985` — static-host manual-refresh guards with focused tests.
- `8022750` — notification entry access for all authorised Admin reviewers.
- `381d0c4` — SPA cache revalidation and mobile install metadata.

Deployment verification utility: `node scripts/verify-notification-hosting.cjs` (read-only HTTPS checks). Sender/schema verification: `node scripts/notification-runtime-check.cjs` (read-only metadata/anonymous denial; no test send or AI request).
