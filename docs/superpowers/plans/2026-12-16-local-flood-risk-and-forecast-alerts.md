# Local flood risk and forecast alerts implementation plan

> For agentic workers: execute this plan task by task using executing-plans or subagent-driven-development after owner approval of the proposed rules. Check each item only after its stated verification. This document does not authorize deployment or paid services.

**Goal:** Show a consistent threshold-based flood-risk card and concise local notifications, with dynamic distance and separate upcoming-rain advisories.

**Architecture:** Admin-published observations and cached weather/forecast data feed one trusted, versioned risk calculation. Home, Alerts and the push sender consume the same saved result. Reuse existing Firebase identity, Supabase public-safe monitoring snapshots, recipient preferences, notification events/outbox and sender. No OpenAI call or new infrastructure.

**Tech stack:** React/TypeScript, Supabase PostgreSQL and Edge Functions, existing web push and Firebase Hosting.

**Spec:** Owner discussion in this chat, 15–16 December 2026; current approved project boundaries in AGENTS.md. The risk table below is a proposal for approval, not an implemented or validated flood forecast.

## Confirmed presentation requirements

- Home keeps the selected town label, e.g. Subang Jaya, and no station names on the main measurement/risk cards.
- Subang Jaya coverage excludes Puchong; it is not the entire MBSJ or Petaling district.
- Home rainfall represents the highest comparable eligible last-hour reading among that area's assigned gauges.
- Flood risk appears above Quick access, using the same gutters, padding and border radius. High is pale red, Moderate pale yellow, Low pale green, unavailable gray; text/icons accompany colour.
- Home headline: High flood risk / Moderate flood risk / Low flood risk / Risk unavailable.
- Example push: High flood risk detected near Subang Jaya · 3.2 km from town centre.
- 3.2 km is calculated, never hardcoded as 10 km. It describes the triggering gauge's distance, not a predicted inundation radius or confirmed flood location.
- Push text has no station name, source branding, countdown or safety paragraph. Source/time remains inspectable in Map/details and underlying records.
- Separate example forecast push: Subang Jaya · Up to 85% chance of rain, 4–6 pm MYT. Never call this flood probability.
- No flood arrival time, affected-area radius, fabricated observations or AI-generated severity.

## Actual current code/status inspected on 16 December

- `user-web/src/pages/citizen/nearbyStationReadings.ts`: current Home selector searches within 30 km and selects a fresh/last-known reading; it does not implement Subang-only maximum rainfall.
- `user-web/src/features/monitoring-alerts/monitoringAlerts.ts`: measured alert candidates currently use a fixed 10 km filter from the selected town centre. This must not be silently reused as the new town coverage definition.
- `user-web/src/components/maps/citizenMapData.ts`: existing app rainfall classifier is Normal below 11 mm/hour, Warning 11–30 inclusive, Danger above 30. These are the app's existing bands, not a newly verified official flood prediction standard. Water uses station-specific JPS Alert/Warning/Danger thresholds.
- `supabase/functions/location-forecast/rainAdvisories.ts`: existing >=80% hourly rain advisory, forecast freshness <15 minutes, qualifying period starts within the next two hours, adjacent hours grouped and overlapping episodes deduplicated. It is currently a forecast advisory, not a flood-risk result.
- `user-web/src/pages/citizen/RainAdvisories.tsx`: existing in-app rain probability/time-window presentation.
- Source branding removal committed locally as `983ec05`; production activation was not performed by that increment.
- `202612090001_monitoring_alert_grouping.sql` exists locally. Read hosted migration state again before activation; do not infer it from an earlier checklist.
- New risk card, risk engine, risk notifications, town gauge coverage changes and forecast browser-push extension are not implemented by this planning increment.

## Decisions and proposed risk rules

### Coverage and distance

Define explicit reviewed area-to-gauge membership. Use catalogue coordinates and locality/catchment evidence; do not match station names by substring, use all of Petaling district, or invent a Subang boundary. Rain gauges and relevant river gauges may have different memberships. A nearby river outside the locality may matter only with a documented hydrological connection.

For this increment, notification origin stays the selected town centre (existing saved preference), with that origin in the wording. This works when the app is closed without retaining new precise GPS. An optional 'from you' version needs a separately agreed current-location persistence/freshness policy; SOS location sharing does not grant that permission.

Calculate distance to the nearest trigger at the highest risk level, using station coordinates and the existing geodesic helper. Preserve all contributing gauge IDs for details/audit. Never use the nearest normal gauge to describe a higher-risk result elsewhere. If coordinates are unavailable, omit the distance.

The 10 km notification filter is existing behaviour, not a new final boundary. Replace the new risk calculation's eligibility with reviewed area membership; retain any defensive maximum only as an explicit configurable rule with a stated reason, not as displayed flood extent. Keep legacy station/PPS notification policies separate unless deliberately superseded to avoid duplicated alerts.

### Approved deterministic table — owner implementation instruction,16December

| Result | Rule |
| --- | --- |
| High | Any relevant fresh river at its Danger threshold; OR fresh rainfall at Danger together with a relevant river at Warning or higher; OR an explicitly applicable official flood warning |
| Moderate | A relevant fresh river at Warning; OR fresh rainfall at Warning/Danger without the High combination; OR applicable official heavy-rain/thunderstorm warning |
| Low | Both rainfall and relevant river coverage have sufficient fresh normal readings, and no applicable warning/elevating trigger |
| Unavailable | Insufficient/missing/stale evidence to justify a level; never silently call it Low |

Use the highest justified result. Missing evidence does not erase a supported High/Moderate; track coverage separately. Alert-level water remains distinct in details; do not quietly relabel JPS Alert as JPS Warning. A generic thunderstorm warning or high rain probability alone does not establish High flood risk. No invented weighted score or confidence percentage.

Measured evidence must be <= the existing freshness window (<30 minutes) and not future-dated; forecasts use <15 minutes; warnings must be applicable, active and from a sufficiently fresh cache. Historical app data may be used in clearly labelled controlled checks, never timestamp-reset into current alerts.

Highest rainfall: latest valid reading per member station, deduplicate by station, compatible last-hour units/periods, nonnegative finite numeric values. Maximum is an area screening value, not rainfall everywhere. Zero is legitimate; absent readings are unavailable. Keep the selected reading ID/time for Map navigation. Do not replace Home water with a maximum across different station datums: choose a documented relevant representative gauge, while the risk engine compares each gauge with its own thresholds.

## Flow

1. User selects Subang Jaya; shared town preference updates.
2. Load approved area-to-gauge membership, published rain/water observations, applicable warning and forecast cache.
3. Validate timestamps, station identity, thresholds and comparable units. Select the area's maximum rainfall and representative water display.
4. Trusted engine computes risk, triggering members, reason code and actual distance; save the versioned result and input fingerprint.
5. Home shows that result in the card above Quick access; Alerts links to supporting Map details.
6. Confirmed risk escalation creates one recipient/area risk notification. Outbox rechecks currentness and preferences before sending.
7. Forecast cache independently identifies qualifying upcoming-rain windows and creates a deduplicated forecast event with probability/time.
8. Same result/episode on refresh produces no duplicate push. Recovery updates the app quietly. Missing evidence expires the result rather than preserving current-looking risk indefinitely.

## Implementation checklist

### 1. Review coverage and lock contracts

Files to inspect/reuse: `supabase/functions/_shared/homeAreas.ts`, JPS catalogue JSONs under `user-web/src/components/maps/`, `nearbyStationReadings.ts`, existing published monitoring/notification SQL.

- [x] Produce reviewable Subang Jaya rainfall and river gauge membership with reasons; explicitly check Puchong exclusions. Do not expand to other towns using guessed mappings.
- [x] Approve the deterministic table and representative water gauge selection. Decide explicit behaviour for towns without reviewed coverage.
- [x] Define shared result: area, level, ruleVersion, inputFingerprint, triggerGaugeIds, reasonCode, observedAt/validUntil, originKind=townCentre, origin coordinates, optional distanceKm, coverage flags. Underlying gauge/source metadata stays accessible.
- [x] Define server-side access and public-safe payload; no Citizen contact/IC/SOS location in risk inputs or pushes.
- [x] Verify representative samples, boundary exclusions, missing gauges and source coordinate conflicts. Commit the verified coverage/contract increment.

### 2. Implement shared calculation and Home

Existing files: `nearbyStationReadings.ts`, `NearbyTownReadings.tsx`, `pages/common/FloodHome.tsx`, `CitizenHome.css`. Proposed feature module: `user-web/src/features/flood-risk/`, with shared pure contracts/calculation at the existing trusted/shared boundary rather than duplicate independent formulas.

- [x] Add meaningful failing tests for maximum rainfall, legitimate zero, missing/stale/future data, different station thresholds, mismatched datums, ties, partial evidence, mixed severities and dynamic distance.
- [x] Implement rules once, retain input provenance and expiry, and make trusted/browser results agree through shared fixtures.
- [x] Replace arbitrary Home nearest-rain selection with approved area maximum; retain selected town label and exact station Map destination.
- [x] Add the reusable risk card above Quick access for Guest, Citizen and Volunteer with existing typography, colour tokens and reduced-motion support.
- [x] Verify at 320/375px, text zoom, keyboard, touch, all levels and unavailable/loading states; no horizontal overflow. Commit only verified work.

### 3. Persist risk transitions and queue push

Existing integration: `supabase/functions/monitoring-admin/`, `supabase/migrations/202612090001_monitoring_alert_grouping.sql`, notification events/outbox and `supabase/functions/citizen-push/appPush.ts`.

- [x] Add one narrowly scoped migration after checking current migration order, with private calculation/audit state and restrictive grants.
- [x] Recompute after an approved Admin publication and relevant warning refresh; define expiry/reassessment from saved data without introducing recurring government collection.
- [x] Persist per-area risk episodes and recipient presentation receipts. Moderate escalation -> Warning notification; High escalation -> Danger immediately. First eligible result grouped once, unchanged quiet, Warning repeat cooldown60min, recovery quiet.
- [x] Avoid risk plus station-alert double push for the same input change; retain station detail in feed/Map. Do not suppress unrelated official weather/chat/SOS/PPS alerts.
- [x] Recheck risk level, freshness, area preference, role, consent and actual origin/distance before delivery; atomic publication and idempotency across concurrency/retry.
- [x] Verify local DB/RLS/outbox/sender integration, changed preferences, two devices, stale inputs, same publication, escalation and delivery failure. Commit.

### 4. Add forecast browser push

Existing files: `supabase/functions/location-forecast/index.ts`, `rainAdvisories.ts`, `user-web/src/pages/citizen/RainAdvisories.tsx`, shared notifications and `citizen-push` sender.

- [x] Reuse existing >=80% / next-two-hours qualifying windows; record grouped window ID, probability, validity and forecast fetchedAt.
- [x] Create recipient events only from confirmed fresh cache results; decide explicitly what authorised cache-refresh mechanism covers closed-app towns (no silent always-running coverage promise).
- [x] Extend trusted job kind/payload/parser/router and sender with concise probability and MYT window copy, no source brand.
- [x] Deduplicate same overlapping period across cache refreshes; no push solely because probability changes85->88 within one episode; stale, cancelled or expired forecast suppressed at dispatch.
- [x] Verify thresholds79/80/100, time boundaries, adjacent/separate hours, midnight MYT, cache failures, area switches, disabled push and role isolation. Commit.

### 5. Integrated verification and separate activation approval

- [x] Complete local controlled flow: Admin publish -> shared readings -> Home risk -> one Alerts event -> sender mock acknowledgement, plus forecast event.
- [x] Run focused unit/DB/sender/UI checks and both app builds. Review normal routes and phone-width interaction; distinguish mocked transport from actual OS delivery.
- [x] Update `docs/RESCUE_FLOW_CHECKLIST.md` with implemented/verified/pending status, commit hashes and controlled records retained.
- [x] Present exact migrations/Edge functions/Firebase site deployment scope for owner approval. Do not apply unrelated pending migrations or change paid budgets.
- [x] After approval, deploy exact reviewed artifacts, read back migration/source versions, and verify hosted normal entry points.
- [ ] With owner-controlled permissions, verify Windows browser and installed iOS PWA receipt, foreground and closed-app scenarios. Report real measured results without guaranteeing delivery timing.

## Definition of done

The same supported input gives the same Home risk and notification level; Subang does not silently include Puchong; distances vary with the trigger; no fabricated radius/countdown; valid fresh forecasts show probability and MYT window; unchanged data stays quiet; source branding is absent from notification copy; missing evidence is visible; implementation, hosted activation and actual-device delivery each have separate evidence.

Local implementation completed16December2026. Hosted activation and actual-device push checks intentionally remain unchecked. See docs/reports/2026-12-16-local-flood-risk-implementation.md for evidence and limitations.

Implementation evidence16December: owner approved risk table through checklist implementation request. Coverage3rain/1water verified against catalogue and official metadata; no captured readings saved. Tests: coverage1, water loader8, source/validation25 passed. See reports/2026-12-16-subang-gauge-coverage.md. Unsupported risk areas return unavailable; main Home measurement behaviour outside reviewed area is retained.


## Implementation rulings and local completion

- Canonical calculation is one trusted SQL function, consumed through a read-only public-safe RPC. The browser validates/displays its result; it does not duplicate the risk formula. SQL result is exercised through the real Home parser in the controlled Admin-publication harness.
- Verified missing USJ F2 water gauge was added with a null external gauge ID and known chartkey27877, not a fabricated identifier. Existing public payload validator now accepts null only for that verified key; missing IDs and unrelated null IDs remain rejected. No source reading was saved as current.
- New kinds flood_risk/rain_forecast use saved selected-town preferences. Browserpush requires existing registereddevice+permission; current risk and forecast remain viewable in Alerts without OS permission. No new GPS persistence.
- Forecast trigger uses existing forecast cache writes, including existing four-town refresh path and normal on-demand reads. No schedule was activated or government collection expanded. Coverage when the app is closed depends on the existing hosted refresh setup and remains a deployment verification item.
- All commits local on codex/flood-risk-forecast; no merge, push or deployment in this increment.

Hosted activation17December: required2migrations/sender/Firebase deployed. Normal signed-in Admin publication and phone-width Home verified using genuine source data; current riskunavailable/zeroalerts correct duefreshness. Physical positivepush pending. Owner declinedcollector update; newUSJ normalUIimport validator remains67-gauge. Details: docs/reports/2026-12-17-flood-risk-hosted-deployment.md.
