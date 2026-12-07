# Shared notifications and phone/PWA implementation plan

> Execute the approved chat and measured-station notification increment, then prepare phone deployment. Preserve unrelated work. No paid AI calls. Hosted migrations, sender activation and Hosting changes require a concrete deployment review before execution.

## Approved goal

Chat, measured rainfall/water-level warnings, existing rescue updates and official warnings should be accessible in-app and by permitted browser push. Extend the existing VAPID sender and worker; do not create a competing push platform. Admin notifications remain reviewer-authorised. A push-service acknowledgement is not proof of an observed phone/Windows banner.

## Shared contracts

- New migration order: `202612070001_app_notifications.sql`, then `202612070002_monitoring_notifications.sql`. Leave older unrelated migrations unapplied.
- Reuse `citizen_push_devices`; preserve existing devices and legacy SOS/weather commands. New `set_app_push_device(p_uid,p_endpoint,p_p256dh,p_auth,p_enabled,p_role)` supports citizen, approved volunteer and trusted admin eligibility. Add an app_role column defaulting to citizen. Role intent never grants eligibility.
- `app_notification_events`: UUID id, recipient_uid, event_key (unique per recipient), kind (`chat`, `mission`, `admin_review`, `monitoring_water`, `monitoring_rainfall`), nullable reference/area/severity, safe title/body, details JSON, created_at, expires_at, read_at. Browser bodies never contain raw chat/SOS, contact or precise victim position.
- Trusted helper `enqueue_app_notification(p_recipient_uid text,p_event_key text,p_kind text,p_title text,p_body text,p_reference uuid default null,p_area text default null,p_severity text default null,p_details jsonb default '{}',p_expires_at timestamptz default now()+interval '30 minutes') returns uuid`. No anon/authenticated execute grant.
- Feed RPC `list_app_notifications(p_uid text,p_limit integer default 100)` returns JSON array `{id,kind,reference,area,severity,title,body,details,at,expiresAt,read}`. `mark_app_notifications_read(p_uid text,p_ids uuid[]) returns integer`. Both verify Firebase identity and current recipient access. Read history may outlive push TTL; stale monitoring rows must be excluded.
- Delivery table `app_notification_deliveries`: bigint id, notification_id FK, device_id FK, attempts, next_attempt, delivered_at, cancelled. Unique(notification_id,device_id). Current recipient/device eligibility rechecked before delivery; sender never receives their own incoming chat.
- Service-only `claim_app_notification_push_batch()` returns `{id,notification_id,device_id,kind,title,body,reference,area,severity,details,expires_at,role}`. `app_notification_push_is_current(p_id bigint) returns boolean`; sender marks delivered via service-only table update after provider acknowledgement. Claim uses transaction locking, bounded attempts/lease and expiry. Stable notification_id tag deduplicates display.
- Monitoring hook `monitoring_app_notification_is_current(p_notification_id uuid) returns boolean`: false stub in migration 1, implemented in migration 2. It must validate fresh, still-active observation/episode and current subscribed town; sender and feed reuse it.
- Push payload version 1 `{version:1,id,kind,title,body,path,expiresAt,tag,severity?}`. Strict relative same-origin allowlist: citizen `/alerts`, `/track`, `/chat/<uuid>`; volunteer `/volunteer/alerts`, `/volunteer/missions`, `/volunteer/chat/<uuid>`; admin `/admin/sos` or `/admin/sos/<uuid>`. Never accept external URLs, protocol-relative URLs or traversal. Browser rechecks sign-in/ownership after click.
- Chat trigger uses only durable new message insertion and trusted assignment/request membership; idempotent retries do not emit twice. Admin review and Volunteer mission event recipients come from trusted tables, excluding the acting user. Preserve legacy Citizen SOS push to avoid duplicate sends.
- Measured alerts reuse station-specific JPS Warning/Danger and app rainfall categories (11–30 mm/1h Warning, >30 Danger), under 30-minute freshness and 30 km selected-town radius. Distance means approximate distance from the town centre. Service-only ingestion of validated public snapshots, never arbitrary browser-submitted readings. No new recurring JPS retrieval without approval.
- Monitoring details shape `{stationId,stationName,kind:'water'|'rainfall',value,observedAt,distanceKm,area}`. Stable active episodes prevent every refresh from re-notifying; a confirmed normal state or expired episode rearms. Partial source failures never clear the unaffected dataset incorrectly.

## Execution

1. Implement and verify recipient/outbox/role-safe subscription commands, plus migration/rollback tests. Audit actual hosted prerequisites before any deployment.
2. Implement measured snapshot ingestion and shared server event generation; wire the existing trusted local refresh server through server-only credentials, fail visibly without inventing browser deliveries.
3. Extend the existing sender and service worker with strict safe routing, expiry, generic event support and controlled tests. Preserve legacy weather/SOS payloads.
4. Add shared authenticated feed, chat pop-ups/badges and Alerts grouping; support push settings for both user roles and reviewer Admin as applicable. Reuse existing components and independent in-app access when permission is denied.
5. Verify role/ownership, outgoing-message suppression, read/dedup, fresh/expired monitoring, browser denial, multiple routes, narrow phone widths and reduced motion. Commit completed verified increments locally.
6. Present exact hosted migrations/functions and source-refresh dependency for approval; verify actual authorised delivery after activation. Do not mark closed-tab delivery complete from unit tests.
7. Prepare PWA manifest/icons, HTTPS Hosting, auth/Maps/backend origins and hosted refresh paths. Confirm target phone/Hosting choice; test installed app and notification clicks on the real device. No offline rescue-data caching is implied.

## Current constraints

### Execution result — 7 December 2026

- Steps 1–5 completed locally with isolated DB/controlled UI/sender verification and focused local commits. Final shared-feed suite: 11 passed; broader focused UI/worker suite: 102 passed. Both production builds passed.
- Step 6 subsequently approved and deployed: only the two notification migrations, existing sender activation and Hosting/origin setup. See [hosted rollout report](../../reports/2026-12-07-notification-hosted-rollout.md).
- Step 7: User/Admin published at `https://rescuflow.web.app`; manifest/icons, HTTPS assets, root worker, origin checks and phone-width browser checks passed. Actual iPhone installation/enrolment/receipt and fresh monitoring ingestion remain pending. Static-site local-only refresh controls are disabled until a hosted refresh endpoint is authorised and implemented.
- Docker was unavailable; isolated PostgreSQL/PGlite successfully ran both rollback suites without touching hosted data. Existing Admin test query typing blocker was fixed and verified.
- Full result and exact limits: [verification report](../../reports/2026-12-07-shared-notifications.md).

- Existing in-app measured alerts and service worker are implemented; only Citizen official-weather/SOS browser delivery is currently hosted.
- Docker daemon is unavailable at the start of this increment. Find an existing local PostgreSQL test route or record the exact SQL verification blocker; do not silently run synthetic migration tests against hosted data.
- Existing unrelated user app TypeScript error: `AdminAiRoute.test.tsx:120` unsupported exact option. Preserve other chats' working-tree edits.
