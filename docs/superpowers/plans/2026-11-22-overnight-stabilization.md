# RescuFlow Overnight Stabilization Implementation Plan

> **For agentic workers:** Use subagent-driven-development after owner approval, with explicit file ownership and lead integration. Steps use checkbox syntax for tracking. Owner approved all six tasks plus verification/reporting on 22 November 2026.

**Approval:** Owner approved all six tasks, autonomous execution until 07:00 MYT, local commits, no push and no deployment. Execution started 01:43 MYT on 22 November 2026.

**Goal:** Finish six bounded consistency/recovery increments in the existing rescue and weather application, verify them, and deliver an evidence-based report by **07:00 MYT, 22 November 2026**.

**Architecture:** Keep React/Vite, Firebase identity, existing Supabase commands/RLS and existing data providers. Reuse authenticated rescue reads and cached weather reads. No database migration, new provider, backend deployment or new schedule is required by this plan.

**Tech stack:** TypeScript, React, Vite, Vitest/Testing Library, existing Supabase/Firebase clients, Google Maps, Node collector tests and Chrome browser checks.

**Spec:** Owner's overnight request and 07:00 MYT deadline in this chat; AGENTS.md; current source. Existing requirements and historical evidence remain in docs/RESCUE_FLOW_CHECKLIST.md.

## Execution outcome

All six features were implemented, reviewed and committed separately. Feature-focused checks passed; full regression remained incomplete after runner stalls. The report deadline was missed during a tool/runtime interruption; see the dated report and ledger for actual results. No push or deployment.

[Morning report](../../reports/2026-11-22-morning-report.md) · [Execution ledger](../../reports/2026-11-22-overnight-ledger.md)

## 1. Inspected baseline

- Branch: `sos-tracking-ui`; latest inspected commit: `9af31a8`.
- Fresh user-web and admin-web production builds passed during planning. Both retain a large-bundle advisory; no new bundle optimization project is proposed.
- Existing working-tree changes are unrelated and must remain untouched: user-web/src/lib/firebase.ts, .vscode/, admin-web/src/pages/ReviewerPage.tsx, docs/RescuFlow_Sign_In_Flows_2026-10-27.docx.
- Public configuration is present for Supabase, Maps and VAPID. Admin Vite reuses user-web's env directory; the absence of admin-web/.env.local is not a missing-credential defect. Firebase has existing public configuration in source.
- Supabase CLI project listing and an authenticated read-only `select 1` succeeded. RescuFlow was ACTIVE_HEALTHY. No credentials were printed or copied.
- Docker is installed but its engine is unreachable. Local Supabase/SQL tests cannot currently run. Deno is unavailable.
- The local app servers were not reachable in the tooling audit. Start/verify them after approval; don't assume yesterday's servers persist.
- Current Citizen/Volunteer/Admin browser identities and privileges have not been revalidated in this planning audit.
- Core SOS/review/acceptance/progress, town selection, weather cache and notification features exist. The proposed work completes specific gaps rather than rebuilding them.
- No verified FastAPI/Pydantic/Gemini service exists in the inspected source. AI contracts/priority policy and provider setup are not part of this overnight increment.

## 2. Approval scope and safeguards

Approval of this plan authorizes the six local increments below, relevant tests, starting the local dev servers, read-only hosted validation, updating documentation and separate local commits. **No push.**

For live town/notification checks, approval also permits temporarily changing the existing signed-in test browser's selected town and synchronizing its existing weather preference, then restoring the initial selection. The existing sender may consequently deliver an already-valid matching weather warning; do not force sends or reset delivery receipts.

Do not create or modify hosted SOS records, approve/reject requests, accept/complete missions, provision reviewers, alter schemas, deploy code, change billing or enable services under this plan. Use controlled fixtures and existing read-only records. Hosted SQL rollback tests are excluded by default; use local SQL only if the existing local environment becomes available without privileged configuration changes.

Preserve the shared mobile frame, original SOS facts, UID authorization, server eligibility/transition rules, private uploads and notification deduplication. Preserve the selected-town versus browsing distinction. Keep JPS/JKM manual; no overnight scraping schedule or automatic manual-file replacement.

## 3. Before leaving the computer

### Already available

- Node dependencies; current app source; existing public provider configuration.
- Working Supabase CLI read access. No new service-role key, email credential or Gemini key is needed for the six tasks.
- Prior successful Maps/Geocoding setup and browser push evidence; current live access must still be rechecked.

### Likely interruptions

| Dependency | What can interrupt | Preparation / fallback |
| --- | --- | --- |
| Machine/session | Sleep, closed Codex, disconnected Internet | Leave this machine awake, Codex open and connected. No work can run while the host is asleep. |
| Firebase roles | Expired sign-in, OAuth/MFA, reviewer or approved-Volunteer access | If convenient, leave Citizen and Admin reviewer signed in. Volunteer needs a separate browser profile for simultaneous different-UID checks. Do not share passwords in chat. If unavailable, complete controlled checks and record the live check as blocked. |
| Supabase | Token expiration, network restrictions | Read access works now. If renewal requires the owner, record it and continue local tasks. No fresh deployment token is required. |
| Docker/local DB | Engine currently stopped; WSL/admin setup might be required | Owner may start Docker Desktop before execution. Otherwise local SQL is blocked; it does not block the six frontend increments. Do not reset databases or install system components overnight. |
| GPS/browser push | Permission prompt or physical Windows/phone observation | Reuse existing permission; don't require new permission to implement these tasks. Physical-device and OS-delivery acceptance stays pending if the owner is unavailable. |
| Providers | Outage, quota, expired/current bulletin contents | Test failure states with controlled fixtures. Never invent a live warning or refresh timestamp to fill an empty screen. |
| Protected tool action | Automatic permission review rejects an action | Use a safe permitted alternative. Record the exact rejected action/reason if still blocked, then continue independent tasks. |

## 4. Implementation tasks and completion criteria

Each task follows: inspect current file → add a meaningful failing behavior test → implement minimal change → focused checks → lead review/integration → separate local commit with checklist evidence. Recover routine errors autonomously; record unavailable access separately from implementation defects.

### Task 1 — Citizen Home shows the real owned rescue summary

**Observed gap:** homeDataSource initializes the real request state as unavailable and never loads the signed-in user's requests. The Home widget therefore remains unavailable while Track already has the request.

**Ownership:** Frontend agent owns new user-web/src/pages/citizen/useHomeRequest.ts and useHomeRequest.test.tsx. Lead owns integration in pages/common/FloodHome.tsx and CitizenHome.test.tsx. trackingData.ts is read-only unless a narrowly required change is agreed with the lead.

**Contract:** `useHomeRequest(uid?: string, source?: TrackingSource): HomeRequest | null`. Null means loading; HomeRequest preserves distinct ready/empty/unavailable states. Reuse `trackingSource.load({ actorUid, signal })`; never trust a client UID as authorization or download other users' requests.

- [x] Test latest active owned request, terminal fallback, empty, failed load, confirmed progress update, account switch and late previous-account response.
- [x] Select the newest nonterminal request; if none, select newest terminal history. Display reference, confirmed status and submission time only in the Home summary; raw facts/photos stay in Track.
- [x] Use one visibility-aware authorized read cycle (existing five-second tracking interval), with abort cleanup and resume/reconnect recovery. No duplicate polling plus subscription loop.
- [x] Preserve custom data-source/preview tests and guest sign-in state.
- [x] Run `npx vitest run src/pages/citizen/useHomeRequest.test.tsx src/pages/citizen/CitizenHome.test.tsx src/pages/citizen/Track.test.tsx` from user-web.
- [x] Where a Citizen session exists, compare Home and Track for the same existing owned reference without changing it.
- [x] Commit the complete Home-summary increment.

**Done:** Home shows the same confirmed owned reference/status as Track and changes automatically; private data never flashes after account changes; empty and failed reads are distinguishable.

### Task 2 — Home forecasts remain current while left open

**Observed gap:** LocationForecast loads only on town change/manual retry, so mounted forecasts can retain elapsed hours and an obsolete freshness state.

**Ownership:** Forecast agent owns pages/citizen/LocationForecast.tsx, optional new useLocationForecast.ts, their tests and openMeteoForecast.ts only if response validation requires it. Do not change external provider contracts or the national spatial layer.

- [x] Add fake-clock tests for a 15-minute visible refresh, elapsed hourly entries, stale retained data, failed refresh, hidden/resume/online behavior, overlapping requests and obsolete-town responses.
- [x] Read through the existing location-forecast endpoint, preserving server caching/locking; no direct browser Open-Meteo fetch or provider schedule.
- [x] Use existing `rainForecastFreshMs = 15 minutes`. Re-evaluate time locally; suppress elapsed hourly entries. If a provider failure leaves fewer than 24 valid future hours, show the actual count and stale state rather than filling it.
- [x] Refresh when visible at the existing 15-minute target and on resume/reconnect when due; stop hidden polling and cancel unmounted/old-town requests.
- [x] Run `npx vitest run src/pages/citizen/LocationForecast.test.tsx src/pages/citizen/RainAdvisories.test.tsx` plus new forecast hook tests.
- [x] Browser-check a real town response and unchanged hourly/daily layout; failure/clock-boundary evidence may be controlled.
- [x] Commit the complete forecast lifecycle increment.

**Done:** The open Home no longer claims old hours/cache as current; selected-town changes stay race-safe and the 80% advisory rule is unchanged.

### Task 3 — Admin queue, mission and dashboard views update automatically

**Observed gap:** LiveSos enables polling/private broadcast only for Live Ops or its drawer. Approval Queue, Mission Monitoring and Dashboard stay static until Refresh.

**Ownership:** Admin agent owns admin-web/src/pages/LiveSos.tsx and user-web/src/test/LiveOpsUpdates.test.tsx plus a new AdminQueueUpdates.test.tsx if useful. No other agent edits LiveSos concurrently.

- [x] Add cases for incoming SOS, mission progress, removed/completed cases, filters, draft review notes, hidden/resume/online, failed reads/recovery and unmount cleanup in every mode.
- [x] Reuse the existing protected `admin:live-ops` broadcast and 15-second fallback. Preserve reviewer checks and RLS; no new public channel or duplicate parent/drawer subscriptions.
- [x] Keep user-entered review notes/filter selection stable during passive refresh. Make failures explicit; do not fabricate zero cases.
- [x] Preserve the existing label that dashboard counts cover the latest returned requests. It already exists; this task does not invent global totals or add an unnecessary count service.
- [x] Run `npx vitest run src/test/LiveOpsUpdates.test.tsx src/test/AdminQueueUpdates.test.tsx src/test/AdminApp.test.tsx` and admin build/lint.
- [x] Check read-only views in an existing Admin session if available. Actual new-status transitions use controlled fixtures, not real rescue actions.
- [x] Commit the complete Admin live-view increment.

**Done:** All four Admin views refresh confirmed authorized state automatically while preserving user work and current data scope.

### Task 4 — Admin weather follows current freshness and KL rules

**Observed gap:** AdminAlerts reads once, only evaluates age on render, can display stale warning cards, and its district picker omits KL.

**Ownership:** Same Admin agent, after Task 3, owns admin-web/src/pages/AdminAlerts.tsx, AdminAlerts.css only if needed, and user-web/src/test/AdminWeatherWarnings.test.tsx. Existing Citizen warning selector/parser remain read-only unless lead approves a shared change.

- [x] Test the exact 30-minute cache boundary, expired/future/malformed timestamps, KL, no matching warning versus unavailable source, duplicates and obsolete responses.
- [x] Reuse existing validated cached-warning logic; do not add a second source/provider.
- [x] Add explicit Kuala Lumpur coverage/filtering and correct territory labels. Refresh cached reads every minute while visible, on resume/reconnect, and remove expired cards at their boundaries without a successful new fetch.
- [x] Suppress stale warning cards; show source/time and honest stale/unavailable states. Keep the original bulletin available separately from concise local facts.
- [x] Run the new Admin weather tests plus existing officialWeatherWarnings/selangorWarnings tests; build both apps if shared imports changed.
- [x] Check Admin → Weather & Alerts against current real cached content if access exists; a no-match result is valid evidence, not permission to fabricate a positive warning.
- [x] Commit the complete Admin weather increment.

**Done:** Admin cannot present stale/expired warnings as current, and Selangor/KL coverage agrees with the existing official warning rules.

### Task 5 — Weather notification town synchronization has visible status

**Observed gap:** WeatherPushPreferenceSync discards all RPC errors; the local town may change while the server temporarily retains the old town with no visible status.

**Ownership:** Frontend agent, after Task 1, owns lib/WeatherPushPreferenceSync.tsx, new lib/weatherPreferenceSyncState.ts and tests, and pages/common/CitizenPushSettings.tsx. Lead owns UserShell.tsx integration and any shared status styling.

**Status contract:** `WeatherSyncState = { uid: string; area: HomeArea; status: 'saving' | 'saved' | 'failed' | 'disabled'; confirmedArea?: HomeArea }`. UI consumers must filter by the current UID/town. Use the existing authenticated `syncCitizenWeatherArea` command/serialization; no new database schema.

- [x] Test deferred/superseded requests, failure/timeout, offline/reconnect, retry, disabled permission/device, sign-out/account change and successful recovery.
- [x] Show selected town and confirmed/pending/failed notification sync state in Settings. Show a concise nonmodal failure/pending indicator where needed; don't clutter the app with routine success popups.
- [x] Retry using the existing minute/resume mechanism; add online recovery and an explicit retry. Never prompt for notification permission during passive sync or label a failed/off device as synced.
- [x] Keep SOS queue/sender behavior and warning deduplication unchanged. No forced test push or receipt reset.
- [x] Run current weatherPush/citizenWeatherPreference/WeatherNoticeScope tests plus new status tests.
- [x] If the enabled Citizen browser is available, temporarily select a town, verify server preference read-back, then restore the initial selection. Do not claim physical OS delivery from an RPC success.
- [x] Commit the complete notification-status increment.

**Done:** A user can distinguish local selection from successful server notification targeting; recovery works and stale account/town callbacks cannot overwrite it.

### Task 6 — Remove contradictory app claims and remaining town inconsistencies

**Observed gaps:** About calls all authentication/rescue work synthetic and claims AI interpretation exists; Volunteer Home's live-map shortcut still reads an old URL area; Home labels KL as Selangor.

**Ownership:** Lead owns pages/common/About.tsx, pages/volunteer/VolunteerHome.tsx, related tests, and the separate small FloodHome.tsx label change after Task 1 is committed. Keep shared stylesheet edits with the lead.

- [x] Test About copy for real Firebase/Supabase rescue functionality, manual observation timestamps, supplementary browser push and AI not yet connected.
- [x] Test Volunteer live-map shortcut after saved-town change despite an old area query; use `useSelectedForecastArea`/existing mapDestination contract.
- [x] Test Kuala Lumpur is labelled its federal territory, not Selangor.
- [x] Preserve current frames, navigation, mission acceptance/progress and external saved-location navigation. No new prototype extras or availability policy.
- [x] Run focused About/VolunteerHome/CitizenHome/navigation tests and phone-width browser checks where the normal role route is accessible.
- [x] Commit this bounded consistency increment, separately from unrelated features.

**Done:** The app's explanation matches the actual implementation and the remaining Home/map shortcuts use the shared selected town correctly.

## 5. Parallel ownership and order

Maximum four agents total, including the lead. Start implementation only after owner approval.

| Wave | Frontend agent | Forecast agent | Admin agent | Lead |
| --- | --- | --- | --- | --- |
| Preflight | Re-read assigned files and contracts | Re-read forecast lifecycle | Re-read Admin modes | Start servers; capture baseline; assign exact ownership; inspect existing sessions |
| A | Task 1 hook/tests | Task 2 | Task 3 | Integrate Task 1 UI; review completed changes; start Task 6 nonoverlapping files |
| B | Task 5 | Read-only review/integration support | Task 4 | Task 6; UserShell/status integration; verify complete entry flows |
| Final | Report tests/issues | Review combined changes | Report tests/issues | Full regression, documentation, commits and morning report |

No simultaneous edits to FloodHome.tsx, UserShell.tsx, global styles, test configuration or migrations. Lead owns these. Implementers report exact changes, commands/results and limitations. Lead verifies integration rather than accepting isolated success as completion.

## 6. Regression, blockers and deadline

- [ ] Run the full frontend suite once from user-web (`npm test`); Admin's test script delegates to this same suite, so don't repeat it unnecessarily.
- [ ] Run `npm run build` and `npm run lint` in both apps. Record pre-existing warnings separately from new failures.
- [ ] Run fixture-only collectors: `node --test scripts/jps-klang-pilot.test.mjs scripts/jps-selangor-manual.test.mjs scripts/jps-rainfall-manual.test.mjs scripts/jkm-shelters-manual.test.mjs`. Do not run their live collectors.
- [ ] Use available existing role sessions for read-only live checks; do not sign different Firebase UIDs into same-origin tabs and pretend they are isolated users.
- [ ] If local Supabase is already available, run existing relevant SQL tests there. If Docker/access remains unavailable, record SQL checks as blocked and continue. No hosted mutation fallback under this plan.
- [ ] Keep permission/network/provider failures bounded. Fix recoverable defects in the approved tasks, retry a transient failure once after diagnosis, then continue independent work if unavailable access/input remains.
- [ ] Record blockers with task, exact missing input/access, attempted action, remaining check and unaffected work completed. Time-expired unfinished work is **unfinished**, not falsely labelled an external blocker.
- [ ] Preserve unrelated edits; inspect staged diff and run diff checks before every local feature commit. Do not push or deploy.

**Time budget:** Approximately three to four hours of implementation/integration with three parallel workers, plus one hour for final checks/reporting. Approval timing affects the available window. Aim to stop introducing changes by 06:00 MYT and deliver the report by 07:00 MYT. If work remains at the deadline, report it honestly rather than calling partial work complete or silently expanding overnight scope.

## 7. Morning deliverables

- [ ] `docs/reports/2026-11-22-morning-report.md`: each task's result, local commit, checks, live evidence, limitations and clickable viewing route; precise blocked/unfinished items; no percentage-complete guess.
- [ ] `docs/RESCUE_FLOW_TEST_CATALOGUE.md`: map each core function to its existing automated, SQL, live-browser and real-phone evidence, with current versus historical dates clearly distinguished. Do not claim every function was retested overnight.
- [ ] Update `docs/RESCUE_FLOW_CHECKLIST.md` with one authoritative current matrix; retain prior evidence under an explicit history section instead of contradictory current-status claims.
- [ ] Reconcile affected README entries with current source; record exact branch/head and deployment state. Local code changes remain **not deployed**.
- [ ] Final report at 07:00 MYT with completed work, checks, unresolved issues and where to view every result. Keep the machine awake until then.

## Explicit exclusions

AI/Gemini/FastAPI implementation or priority weights; approval email/sender setup;
continuous/background GPS; PWA/offline/iPhone installation; chat/ratings/account role
switching; new Volunteer availability/revocation policy; JPS recurring scraping or
live manual data replacement; new provider/key; billing/resource changes; production
workflow mutations; push-delivery claims without observation; new hosting deployment;
Git push; unrelated refactoring or blanket fixes outside the approved increments.
