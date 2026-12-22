# Isolated held-out AI evaluation — inference completed, grading provisional

Owner approved 20 one-shot live requests, maximum US$0.60 before tax, separate from production allowance. Exactly20 requests completed (all HTTP200),15 validated and5 rejected by application semantics, no retries/unknown usage. Recorded9848input+2882output tokens; actualcostUS$0.020355; meanlocalpipeline3509.45ms. Frozen dataset/prompt/code/request hashes verified; no production database/notifications/allowance access. All outputs remain outside Git in `C:\Users\chloe\Downloads\RescuFlow_AI_Evaluation\heldout-live`. Assistant-provisional review is explicit: usable field scores12/20people,15/20children,14/20depth,15/20injury,14/20source,11/20details;11/20strict cases;4/20returned responses flagged for unsupported subgroup/current-count/exactness/certainty claims. Rejected outputs scorezero across usable fields; raw output and offline replay diagnostics retained. Researcher confirmation/correction remains pending; not formal UAT. No prompts, normalizers or dataset labels changed using held-out answers. Offline runner/transport/dataset tests previously25passed. [Frozen protocol and commands](../ai-service/evaluation/HELDOUT_RUNNER.md).

# Descriptive database columns — 18 December 2026

Owner-approved column-only rename **deployed**: migration `202612180001` renamed 142 hosted columns with all stored rows, types/defaults, constraints, RLS, grants and RPC contracts verified inside the transaction. Six Edge dependencies, isolated User/Admin Hosting release from `86581fa`, and worker revision `rescuflow-sos-ai-00007-xv2` deployed. All 12 hosted rollback-only workflow suites passed; 38 permitted REST projections, anonymous denials, worker health and exact hosted assets verified. AI allowance/settings and all four schedule states/definitions match the prior checkpoint; worker resources/secrets/commands/scaling preserved. No test provider call or persistent test records. Local verification: 39 frontend, 84 Edge and 302 Python tests pass; existing historical fixture failures remain documented. Unrelated UI edits excluded. Signed-in browser interaction and real-phone push were not newly tested. [Exact verification and deployment](reports/2026-12-18-column-renames.md).

# Flutter prototype retirement — 15 December 2026

Removed the historical `mobile/` source from the checkout with owner approval. Git history at `3a183ca` retains the prototype, and the local archive matches all 87 tracked files. Both web production builds and all five Hosting assembly tests passed. At 390 px in Edge, the Volunteer application form, sample mission card and detail sheet rendered without horizontal overflow. Verification used local builds and example data.

# Volunteer source cleanup — 15 December 2026

Removed seven unused Volunteer prototype files, three stylesheet imports and the old mission-list selectors. Kept the active rules in `Missions.css`. User production build and lint passed with existing warnings. The focused suite passed 59 of 61 tests. Two mission-preparation assertions still expect the removed “No Admin-reviewed recommendations yet” copy, and both failures reproduced on the pre-cleanup commit. At 390 px in Edge, the local example mission card, detail sheet and application form rendered without horizontal overflow. Signed-in browser and physical-phone checks were outside this local cleanup.

# Admin source cleanup — 15 December 2026

Removed 26 unused Admin files across prototype pages, two prototype-only helpers and unloaded stylesheets. Admin production build, lint and all 37 focused route, review, monitoring and notification tests passed. Verification used controlled test data.

# Alerts source cleanup — 14 December 2026

Removed unused Admin prototype branches from the Citizen and Volunteer Alerts components, along with the prototype components and their style rules. Both production builds and lint commands passed with existing warnings. The focused alerts and Admin route suite passed all 72 tests. In a 390 px Edge development preview with example data, Alerts and Heavy rain warning rendered without horizontal overflow. Signed-in browser, physical-phone and hosted verification were outside this local cleanup.

# AI workflow corrections — 8 December 2026

Independent Monitoring sources coverage, concise Safety reminders and narrow multilingual causal validation fix deployed. CloudRunrevision00006-5fp healthy100%traffic;56Python checks,12UI/route checks,Adminbuild and Hostingverificationpassed. Signed-in failedcase showed4of4availableinputs/100% independently ofAI. Originalfailedjob unchanged. **One approved live diagnostic response was lost by the agent's WindowsCP1252 recorder; actualoutput/cost notretained,maxguardedUS$0.03,no retries. Full live provider→save acceptance is NOT passed.** [Exact implementation, verification and limitations](reports/2026-12-08-ai-workflow-corrections.md).
# Failed-AI rules fallback — 8 December 2026

Implemented, pushed and hosted in `9bb3f69`: failed/unavailable Admin analysis now displays labelled rules-based safety guidance from original form selections; original report, priority engine and truthful evidence coverage remain. Safe allowlisted failure codes retained. Root4 fallback/parser/panel checks, existing normal-route10 checks and Admin build passed. Actual signed-in failed hosted case showed the green fallback with trapped-case guidance after deployment. Live HTML/assets/worker/manifest matched build. No decisions, message sends, new model call or paid retry.

Diagnosis: latest job ended invalid_output after1 attempt; its existing provider usage settled US$0.00079425. Cloud Run wake returned200/19.26s, proving an active worker/provider attempt. Exact rejection cannot be recovered: production retains only a coarse safe code; schema/semantic validation, final provenance checks or a generic worker exception can produce it. Do not claim a particular mistranslation or failed field. Underlying generative rejection remains unexplained; fallback restores review guidance, not AI translation or invented evidence. Rules guidance is for Admin review, not automatically shared/approved instructions.
# Hosted source-fetch correction — 8 December 2026

Actual signed-in hosted Water67/67 and Rainfall296/306 observations now captured successfully after replacing the rejected Deno identity with honest RescuFlow request headers. Caption removed, capture cooldown shown as a disabled countdown, safe retry/failure states deployed.28 source checks,9 Admin/client checks and Admin build passed. No snapshot published or notification/AI send. **PPS remains blocked by a hosted source timeout despite20s request/45s total allowance; local PPS fetch succeeds, which is not hosted acceptance.** [Actual checks, commits and remaining blocker](reports/2026-12-08-monitoring-fetch-fix.md).
# Hosted Admin monitoring — 8 December 2026

Owner-approved migration `202612070003`, monitoring-admin v1, citizen-push v9 and User/Admin Firebase Hosting are deployed. Live route/assets/worker/manifest, origins, anonymous denial, publication role grants and unchanged sender schedule verified. No snapshot published or paid AI call made. Actual signed-in capture → publication and fresh threshold/device delivery remain pending; browser opening timed out. [Hosted entry, exact checks and limitations](reports/2026-12-08-hosted-monitoring.md).
# Admin manual monitoring publication — 7 December 2026

Implemented and pushed on `codex/admin-monitoring-publish`: manual Admin capture/import → preview → confirmed atomic shared publication; Guest/Citizen/Volunteer published readers; nearby Water/Rain Warning and Danger; PPS opens/closures and approved 50%/80%/100% capacity alerts. Local database/source/sender/frontend checks and both production builds passed. Controlled phone-frame browser preview/publish/failure retention checked; no hosted writes or external notification sends. Hosted migration `202612070003`, `monitoring-admin`, updated sender and Hosting build await separate approval. Original checkout unrelated edits preserved. [Verification, commits, preview and deployment limits](reports/2026-12-07-admin-monitoring-publish.md).
# Hosted notifications and iPhone site — 7 December 2026

Owner-approved pair `202612070001`/`202612070002` applied to hosted (25→27 history entries); existing `citizen-push` deployed/enabled with its minute schedule and credentials preserved. Published User/Admin at https://rescuflow.web.app; HTTPS assets, worker/manifest/icons, origins, Auth domain and restricted Maps access verified. No paid AI call or test SOS/chat send. Actual iPhone enrolment/receipt and fresh monitoring ingestion remain pending. Static-site local-only refresh controls are disabled. [Rollout verification and next steps](reports/2026-12-07-notification-hosted-rollout.md).

# Notification extension checkpoint — 7 December 2026

Shared chat/role-safe app and browser notification infrastructure, trusted measured-station ingestion, Safari manifest/icons and Firebase Hosting assembly implemented locally. Isolated PostgreSQL rollback suites, 102 focused UI/worker checks, final 10-check provider/Admin rerun, 25 refresh/bridge tests, 17 sender tests, four Hosting tests and both production builds passed. Controlled phone-width previews at 390/320 px verified. Hosted migrations/sender activation, trusted source bridge activation, Hosting/origin configuration, hosted refresh endpoints and real-phone/Windows receipt remain pending; no external send or paid AI call. [Report and preview links](reports/2026-12-07-shared-notifications.md).

# Admin review workspace and original form details — 1 December 2026

Rebuilt the normal review as a desktop centre case column plus right decision card, with priority held above the scrolling content; phones stack with normal page scrolling. Added restrained priority glow/arrival animation with reduced-motion fallback. Main case details now use original submitted values/address, with a disabled non-calling contact button. Removed prominent test/app-data wording and Refresh assessment; actual coverage/source timestamps remain truthful and source controls are inside Sources. Preserved all extracted facts/citations and monitoring access after AI failure. Actual signed-in desktop/375px, centre-scroll invariance and override-form fit verified without decisions/provider calls; builds/lint and focused regression suites passed (export-only checks remain skipped). [Verification, limits and screenshots](reports/2026-12-01-admin-review-workspace.md).

# Saved app-data evidence test — 1 December 2026

Local Admin defaults to App data test, using the app's actual saved rainfall/water files and warning cache. The labelled test percentage counts available inputs, independently of age, while Report-time evidence preserves the original saved checks/freshness. Location requires real nearby-town comparison; stations are bounded to 30 km and water thresholds remain station-specific. Source dates are retained inside Sources. Actual signed-in saved case displayed 100%/4 inputs and unchanged report-time 0%; no decisions or provider calls. Fifteen source/component tests plus mode switching passed within the final 74-check AI suite; normal route/queue19, Admin build/lint and 375 px acceptance passed. [Behavior, actual readings, limits and preview](reports/2026-12-01-saved-app-evidence-test.md).

# Admin Citizen-note and review controls — 1 December 2026

Added an editable Tab/touch-insert status draft, preserved explicit sending through confirmed Admin decisions, and blocked unchanged generic drafts as rejection reasons. Moved Back to the top left, hid empty Volunteer guidance boxes and grouped source timestamps inside one disclosure. Focused and combined checks, normal-route regressions, production build/lint and signed-in narrow-screen checks passed without decisions or paid calls. [Actual tests, limits and preview](reports/2026-12-01-admin-note-navigation.md).

# Simplified Admin SOS review — 1 December 2026

Owner clarified to keep evidence percentage and case priorities visible. Removed duplicate AI Rescue details and repeated original-form cards; priorities/reason → one Case details → evidence with expandable limitations → light-green Volunteer suggestions → cleaned message/original. Existing priority engine, freshness calculation and trusted decision/sharing commands remain unchanged. Confirmed coordinate-only location and source-backed count/depth differences retained. Actual signed-in saved success/failure entry, keyboard disclosures and 375 px layout checked without writes or paid calls. Focused Admin AI, normal-route and Volunteer regression checks and both builds passed; see [actual verification, limits and previews](reports/2026-12-01-admin-review-simplification.md). No deployment or push; unrelated working edits preserved.

# Shared water-level refresh and historical area rainfall peaks — 1 December 2026

Owner requested reading refresh/consistency, then selected each area's strongest available 30 November rainfall period for Klang and Subang Jaya. Water file refreshed at 08:41 MYT with 66/67 numeric station readings, actual source times retained. Historical rainfall now uses Klang 2.0 mm at 09:20 and Subang-area 44.0 mm at 07:15 on 30 November; raw JPS rows verified. Home visibly dates historical observations and selects the correct area peak; Map links show the same station/value/time. Current alerts and SOS evidence do not treat historical rain as fresh. Final Cloud Run revision 00005-2ct ready with identical final data hashes; original SOS assessments unchanged, no paid calls or new schedule. 16 collector/history, 53 focused UI and nine offline evidence tests passed; app build/type check and lint passed (existing warnings). Actual Guest Subang and signed-in Citizen Klang Home → Map checked; Volunteer shared-component verification only. Separate local linked-station loading fix in b875784. [Final scope, data, evidence, limits and preview](reports/2026-12-01-jps-refresh.md).

# Rescue coordinates and persistent coverage display — 1 December 2026

Rescue details now shows only the confirmed saved map latitude/longitude, with no typed-address or AI-landmark fallback. Coverage remains visible across loading/queued/processing/failed/unavailable states, with explicit pending/unavailable text; completed 0% explains that no fresh evidence is usable. Actual evidence computation and original reports are unchanged. Six new regressions reproduced the previous behavior; 46 focused UI tests, production build/type check and lint passed (existing warnings remain). Actual signed-in saved Admin card verified. No paid call or hosted change. [Behavior, verification and preview](reports/2026-12-01-ai-location-coverage-display.md).

# New Citizen SOS live AI test passed — 1 December 2026

Owner authorised one new call ≤US$0.03, no retries. Actual signed-in Citizen localhost form submitted one labelled synthetic house-no42 / three-person evacuation SOS with a confirmed public map pin. Hosted queue/Edge/Cloud Run saved one successful assessment on one attempt; actual signed-in Admin displays the cleaned English, structured facts, separate qualitative/message and ankle-depth/form values, and expandable original. Settled cost US$0.001155 (490 input / 175 output); total shared usage now three calls / US$0.00311775. Report retained under review; no approval/rejection or paid retry. Coverage stays 0/4 due stale/missing monitoring, independent of successful extraction; priority still requires Admin review. [Actual output, screenshot, cost and record](reports/2026-12-01-house-number-live.md).

# Admin SOS queue date order — 1 December 2026

Owner requested date-first ordering. All queue filters now use submission time descending (newest first), with reference as a stable tie-breaker; urgency badges remain visible. Verified through the actual signed-in Admin queue: All and Pending put the 1 December 05:59 request first, above older High-priority requests. Admin production build/type check passed (existing chunk-size warning). No database writes or paid API calls. Preserved unrelated dashboard edits in the same source file.

# SOS validation and Admin refresh fixes — 1 December 2026

Owner's saved SOS reached AI once but ended `invalid_output`, with no saved assessment. Reproduced and fixed attached house-identifier validation offline without treating address numbers as people; 289 offline AI tests passed. Existing Cloud Run image updated to ready revision `rescuflow-sos-ai-00003-mbs`, health confirmed, allowance unchanged. Fixed Admin pending-card polling after hidden tabs/reconnect and retained content during refresh; 33 component tests, Admin build and lint passed (existing warnings remain). Actual signed-in Admin shows the affected report under review with explicit processing failure and enabled manual approval. No paid retry, new model call, synthetic assessment insertion or decision on the owner's case. Total allowance usage at check: two attempts / US$0.00196275. Failed case remains available for manual review; future output is still validated. [Cause, deployed fix and verification limits](reports/2026-12-01-sos-missing-ai-update.md).

# Cloud SOS AI active and accepted — 1 December 2026

Owner-approved Cloud Run deployment, migration 202612010001, named minute recovery and subsequently approved secure Edge forwarder are active. The same actual Citizen SOS c7460d9d-87fb-4897-84de-540c93cdce7c passed saved queue → Edge → cloud AI → saved assessment → signed-in Admin approval/reload → Citizen Track. One model attempt, no paid retries, cost US$0.001074 (454 input/163 output). Verified exact US$1/100-call/28 January 2027 23:59 MYT guard, active intake and successful recovery execution. Remaining at read: US$0.998926/99 calls. 26 Edge tests, strict TypeScript and local SQL rollback checks passed; 375 px Admin card/original/approval checked with no overflow. Initial wake safely blocked on hosted pg_net ACLs; approved Edge correction resumed the same case without another SOS or paid retry. One labelled synthetic approved report retained, no unrelated migrations/functions/edits changed. Monitoring evidence is stale/missing (0/4), independent of working cleanup. [Live output, deployment evidence, limitations and test links](reports/2026-12-01-cloud-sos-live.md).

# Cloud Run SOS processing prepared, not deployed — 1 December 2026

Owner selected Cloud Run free tier after reviewing the paid always-on option. Prepared request-triggered authenticated Python processing, shared Supabase allowance reservations, private post-commit wake and separate minute recovery setup, disabled service template and allowlisted cloud image. All 276 offline AI tests passed; local PostgreSQL rollback checks passed and retained no records/Vault values; offline cloud container check passed with zero forbidden secret paths. Read-only hosted audit confirmed intake false, runtime budget absent, existing pg_net/pg_cron/Vault; read-only Google audit found project rescuflow with billing and Run/Build/Registry already enabled. No new hosted migration, API enable, secret/grant, scheduler, push/deployment, worker activation or paid call. Proposed allowance remains unapproved: US$1 before tax / 100 calls / 28 January 2027 23:59 MYT, whichever stops first. Cloud compute expected inside free allowance, ancillary charges possible. [Exact setup, cost and activation review](../ai-service/CLOUD_RUN_SETUP.md).

# Actual Citizen browser AI flow passed — 1 December 2026

Signed-in Citizen SOS form → durable hosted receipt/queue → authenticated local worker/FastAPI → one live AI call → validated saved assessment → signed-in Admin approval → Citizen Track Approved passed. Blank optional urgency regression fixed. All 227 offline AI tests passed. Actual cost US$0.0009525 before tax, no retries. Admin at 375 × 812 had no horizontal overflow; original expansion and approval/reload verified. Trusted reads confirmed one succeeded attempt/assessment and approval. Intake is paused and the temporary worker stopped; always-on hosted service and ongoing spend remain separate. Two new labelled test reports retained (one pre-provider failure, one success). [Actual response, screenshots, limitations and preview](reports/2026-12-01-citizen-ai-browser-success.md).

# Citizen-browser optional urgency fix — 1 December 2026

Actual signed-in Citizen form receipt `026e0d09-abcf-4237-bea0-1dd87716db05` exposed blank optional urgency (`""`) failing the nullable AI contract before inference. Normalize that exact empty choice to unknown/null in the AI representation, preserving the original SOS. Regression reproduced the failure before the fix; the full offline AI suite now passes 227 tests. No paid attempt was made; intake confirmed paused. Browser retest and Admin acceptance remain pending.

# One actual localhost Citizen-browser test prepared — 30 November 2026

Owner clarified that ten calls are not required; prepare only one new SOS trial under the stricter US$0.03/no-retry limit. Added a temporary private worker that waits for an actual `TEST ONLY` Citizen form submission, binds its one-request guard to the submitted sentence, and pauses/stops after one processed case or timeout. No report is seeded by this runner. Three offline guards passed, and `browser-one-01` reached ready state. Actual user input/result remains pending; do not count readiness as browser acceptance. Session accounting stays ignored and contains no message text or secrets. [Window instructions and status boundary](reports/2026-11-30-one-browser-sos-test.md).

# Corrected live SOS AI through Admin approval — 30 November 2026

Under a fresh one-call US$0.03 allowance, the corrected real saved-SOS flow passed: trusted synthetic submission → automatic queue → private worker/authenticated FastAPI → one real provider response → validated saved assessment → signed-in Admin display and approval. Actual cost US$0.000792 before tax (450 input/101 output), no retries. At 375 px the real card showed four people, one child, both depth sources, cleaned message and expandable original without overflow. Approval/High and the assessment persisted after reload; trusted reads confirmed one succeeded assessment and one attempt. All 218 offline AI tests passed. Intake is paused and the temporary service stopped after the authorised call. Genuine Firebase Citizen-browser entry, ongoing session allowance, broader evaluation and always-on operation remain separate. [Actual response, screenshot, test link and boundaries](reports/2026-11-30-corrected-live-sos-success.md).

# Hosted intake and first live saved-submission check — 30 November 2026

Owner authorised `202611300001` and one bounded synthetic live call. Applied exactly that migration; history now has 24 versions and unrelated pending migrations remain untouched. Server-only local configuration is prepared. The automatic queue/private worker/authenticated FastAPI path reached OpenAI once (HTTP 200, US$0.00075075 before tax) but rejected a combined total/child field. Replayed and fixed the format offline with source-bound checks; 218 offline AI tests passed. The failed hosted result remains failed; actual signed-in Admin could read the original and approve manually, with High priority and reload persistence. No paid retry. Intake is paused, provider/worker flags are off, and the temporary service stopped. One new TEST ONLY report is retained alongside the two earlier cases. [Actual result, architecture and test link](reports/2026-11-30-intake-activation-and-live-test.md).

# Saved-SOS automatic AI integration prepared locally — 30 November 2026

Added default-off durable after-save queueing, private one-attempt worker commands, evidence sealing and the bounded server worker. Normal trusted Citizen-submit → automatic queue → authenticated loopback message-only FastAPI → saved Admin read → reasoned approval passed locally with a controlled provider and rollback; the invalid-output/manual-approval path passed too. Admin layout now puts coverage above analysis, with evidence alongside on desktop and stacked at 375 px. Actual signed-in browser layout/keyboard/original checks passed without horizontal overflow. No paid calls or new hosted changes. The new `202611300001` migration and intake remain undeployed/inactive; real Citizen-browser automatic model processing needs the separate activation steps. [Report and screenshots](reports/2026-11-30-sos-ai-submission-process.md), [server setup](../ai-service/SAVED_SOS_SETUP.md).

# Hosted AI/Admin migrations and signed-in acceptance — 30 November 2026

Applied only `202611240001`, `202611280002` and `202611290001` with transactional history entries. Hosted history now has 23 versions, exactly three more than before; chat/retired-landmark versions remain unapplied. Actual signed-in Admin testing through the normal route at 375 × 812 passed the saved synthetic AI card, 75% coverage/details/original expansion, required override reason, confirmed High → Medium override, zero-coverage approval retaining High, and reload persistence with decision controls removed. Trusted reads confirmed decision audits. Separate hosted rollback-only checks passed reason and repeat-decision guards. No paid API call, worker activation or frontend deployment. [Evidence, screenshots and test-record accounting](reports/2026-11-30-hosted-ai-admin-verification.md).

# Hosted AI/Admin migration audit — 30 November 2026

Read-only hosted history and catalog inspection confirmed that the AI tables/RPC and priority functions are absent, rather than merely hidden by a stale cache. Existing rescue/reviewer prerequisites are present and their relevant baseline function bodies match local. The proposed selective application set is `202611240001_sos_ai`, `202611280002_sos_ai_cleaned_message`, then `202611290001_sos_review_priority`. Exclude the pending chat/retired-landmark chain from this increment. No migration was applied and no paid API was called. Populated-card testing will additionally require a separately authorised controlled saved assessment; schema application alone leaves existing cases AI-unavailable. [Exact scope, effects, hashes and verification plan](reports/2026-11-30-hosted-ai-migration-audit.md).

# Signed-in Admin acceptance checkpoint — 30 November 2026

The owner signed in through the normal Admin entry. Actual Firebase identity, verified email and trusted SOS reviewer access passed. Basic hosted SOS reads work, but the queue fails because its priority field is not exposed (`42703`); the private AI assessment RPC is also unavailable in the hosted API cache (`PGRST202`). At 375 × 812 the queue shows its load error without horizontal overflow. Actual browser coverage, approval/override, audit, refresh and duplicate-decision acceptance remain blocked pending a hosted migration/API exposure audit and separately approved deployment. No hosted report was created or changed.

Separately reran all three controlled normal-route tests and the local PostgreSQL priority/approval suite successfully. All seven synthetic SQL reports rolled back. No paid calls. [Detailed acceptance result and notification next steps](reports/2026-11-30-signed-in-admin-acceptance.md).

# Multilingual preparation and Evidence coverage — 30 November 2026

Prepared 50 draft synthetic reports, split into 30 development and 20 held-out cases across English, Malay, Chinese and mixed-language messages. The evaluator validates schemas and split isolation and keeps expected labels outside model input. Five selected development requests passed offline SDK budget preflight with zero provider attempts. Fixed demonstrated Chinese/Malay count grounding, idiomatic “no one” and Chinese depth/prose validation errors. The proposed live batch awaits a separate numeric approval.

Added source freshness metadata and the approved Evidence coverage percentage with keyboard Show details. At 375 × 812 the fresh synthetic case displayed 75% from three usable checks. Location stayed excluded despite a confirmed pin. Actual source times and reasons were visible, and reduced motion disabled the 400 ms animation. The snapshot ages normally.

The combined Python suite passed 203 checks, Admin passed 38 (two optional standalone exports skipped), and all three normal Admin-route tests passed. Controlled route tests verified zero-coverage approval, required override reason and display only after confirmed response. Local transactional SQL tests verified approval and priority auditing. The normal Firebase browser sign-in flow was outside this verification. The Admin production build and both local saved-review modes passed. No paid calls. [Report and preview](reports/2026-11-30-multilingual-and-coverage.md).

# FIRST evaluation set completed — 30 November 2026

FIRST-04 ran once under the proposed US$0.03 ceiling, costing US$0.0008835 before tax for 356 input and 137 output tokens. Its summary preserved source attribution and no reported injury. Offline application normalization corrected the structured rising-water trend and negative injury classification. Water depth now stays unknown while the neighbour's unconfirmed report remains visible under Reported conditions.

All four latest captured responses passed the saved-adapter and Admin regression checks. Full results, original-output limitations, costs and preview links are in the [FIRST results report](reports/2026-11-30-first-set-results.md). The Python suite passed 149 checks. Admin passed 31 tests, with two optional standalone exports skipped. No additional paid request was made after FIRST-04.

# FIRST-04 ready for live approval — 30 November 2026

The runner now supports the fourth prepared case. Eleven offline runner and controlled-message checks passed. The default CLI preflight made zero provider attempts and estimated a maximum US$0.0247815 before tax. Acceptance requires three people, the neighbour as the source of rising water, the Citizen's inability to confirm it, explicit absence of injury, and unknown water depth. A new live call needs separate owner approval.

# FIRST-03 requested retry — 30 November 2026

Interpreted the owner's retry instruction as one new attempt under the previous US$0.03 ceiling. Tightened the message-only instructions and added an offline regression rejecting the previous unsupported causal explanation while preserving explicit source causes.

The new response was faithful: “Two people are waiting in front of shop M. The water depth cannot be told. The signboard is blurry.” Initial live validation failed because the model wrapped every excerpt in quotation characters absent from the source. An offline normalization now removes a single matching wrapper only when the inner text occurs exactly in the original report. The unchanged captured summary and normalized source excerpts then passed the saved-worker/database replay with rollback.

Usage was 352 uncached input and 130 output tokens, US$0.000849 before tax. There was one provider attempt and no automatic retry. All 140 offline AI checks and the Admin build passed. At 375 × 812 Admin showed shop M, two people, unknown depth, Not sure and unavailable depth comparison without horizontal overflow. Preview is `/admin/dev/panic-review?case=FIRST-03-retry`. This proves this recorded example after source-checked normalization, while broader faithfulness remains under evaluation.

# FIRST-03 live content review — 30 November 2026

One authorised call returned HTTP 200. Usage was 308 uncached input and 108 output tokens, US$0.000717 before tax, with zero retries. Automated validation passed. Human content acceptance failed because the cleaned message attributed unknown water depth to the blurry signboard with “because”, although the original did not establish that relationship. The shop remained “shop M”, two people were retained and no depth measurement was invented.

The exact captured response passed the local saved worker/database replay with original integrity and transaction rollback. Admin displays “in front of shop M”, message depth “cannot tell how deep”, form “Not sure” and “Depth comparison unavailable”. The evaluation page flags the content failure and preserves the unedited model summary. Verified at 375 × 812. Review link is `/admin/dev/panic-review?case=FIRST-03-live`. Next work is an offline faithfulness regression before any separately approved retry.

# FIRST-02 live acceptance — 30 November 2026

The approved single call to `gpt-5.4-mini-2026-03-17` returned HTTP 200 and passed validation. Usage was 312 uncached input and 101 output tokens, US$0.0006885 before tax, with no retry. The exact summary retained five people upstairs and the elderly woman's walking difficulty. Water depth remained unknown. The structured output did not include the upstairs clue as a separate fact.

The captured response then passed through the local worker, authenticated FastAPI, PostgreSQL and private reviewer read with rollback. Admin showed 3–5 people and Group size differs using the unchanged form selection of three. The preview is `/admin/dev/panic-review?case=FIRST-02-live`. Its monitoring snapshot is synthetic. This establishes this example's acceptance, while broader model reliability remains under evaluation.

# Message-mode urgency and reviewed preparation — 30 November 2026

The message-only adapter now reuses the existing approved urgency-signal vocabulary through a single source-checked helper. The database remains the priority engine. Application preparation rules map direct reported needs to the existing resource categories, with confirmation required and exact excerpts retained. Qualified, negated and secondhand reports are handled conservatively.

The controlled local mission roundtrip verified High, Medium, Low and unassessed outcomes, Admin approval, idempotent Volunteer acceptance and guidance visibility before/after Admin resource review. Unrelated Volunteer and Citizen reads were denied. Records rolled back. The 136-test AI suite and 19 mission guidance checks passed. Admin and assigned Volunteer previews both fit 375 × 812 with no horizontal overflow. This increment made no provider requests.

# Local saved-SOS message integration — 30 November 2026

Optional authenticated FastAPI mode `AI_ASSESSMENT_MODE=message-only` now connects the simpler extractor to the existing worker and private Admin RPC. Application comparisons generate count and water-depth discrepancies while retaining the trusted evidence snapshot and original SOS. Provenance distinguishes the extraction contract from the saved-review envelope.

Four synthetic saved cases and one failed-output case passed through loopback HTTP and local PostgreSQL with rollback. A second worker pass was idle after both success and failure. The 98-test Python suite passed. Admin rendered the database export in its normal assessment component; 28 tests passed and one unrelated optional legacy export check skipped. The Admin production build passed. The saved FIRST-01 preview fit 375 × 812 with no horizontal overflow.

The new mode is explicit opt-in. The follow-up above restores source-backed text signals and preparation within this mode. Real-user enqueue and hosted deployment are pending. This increment made no provider calls.

# Simplified FIRST-01 live evaluation — 30 November 2026

The approved single request returned HTTP 200, used 313 uncached input and 123 output tokens, and cost US$0.00078825 before tax. The English summary and knee-level depth were faithful. Live validation failed on the total formatted as “4 people” and a child subgroup labelled as another total. After a source-checked normalization change, replay of the exact saved output passed offline. All 85 Python checks passed. The Admin preview at `/admin/dev/panic-review?case=FIRST-01-simple-live` displayed four people, one child, both depth sources and their compatibility at 375 × 812 with no horizontal overflow. No paid retry or deployment.

# Overnight AI pilot verification — 29–30 November 2026

Steps 1–3 of the [overnight plan](superpowers/plans/2026-11-29-overnight-sos-ai.md) passed offline. The single-call runner’s default preflight made zero attempts and estimated US$0.024576 maximum at the pilot rates. Controlled FIRST-02 through FIRST-04 cases passed. The combined Python suite passed 84 checks, and all 25 Admin AI checks passed using the local rollback export. FIRST-01’s depth comparison and English example were visible at 375 × 812. Live validation of the simplified contract awaits a fresh one-call budget.

# FIRST-01 message-only offline evaluation — 29 November 2026

The evaluation adapter sent only the synthetic SOS text to a mock transport. Its structured response allows an English summary and excerpt-backed facts. The full rejected rerun and isolated translation, citation and extra-field failures passed regression checks. The accepted controlled output matched the Admin fixture. At 375 × 812, Admin showed “Knee-deep”, “Knee to waist” and the app-computed “Within selected range” with no horizontal overflow. The Python suite passed 76 tests. No provider calls. Live quality of this simpler contract remains untested.

# FIRST-01 revised live rerun — 29 November 2026

One call, no retries. HTTP 200, 1,228 uncached input and 398 output tokens, US$0.002712 before tax. Fact evidence IDs were correct. The returned summary echoed the mixed-language report, the depth fact remained “Air smpai lutut”, and the model flagged a compatible form range as conflicting. It also cited the report as monitoring context despite an empty evidence bundle. The validator rejected the response. The local Admin evaluation preview at `?case=FIRST-01-live` shows the rejected summary and source depths separately from the offline example.

# FIRST-01 offline correction — 29 November 2026

Replayed the recorded failure and verified the wrong evidence ID, copied mixed-language summary, and widened message depth each cause rejection independently. A controlled correction passed validation; all 70 offline Python tests passed. At 375 × 812 the Admin card displayed “Knee-deep” under Citizen message and “Knee to waist” under Form selection, alongside the English cleanup and expandable original. The preview uses an authored example. Improved live model performance remains unverified.

# FIRST-01 real provider result — 29 November 2026

One synthetic assessment call to `gpt-5.4-mini-2026-03-17` returned HTTP 200 in a 9.0-second assessment run. Usage was 1,122 uncached input and 269 output tokens, or US$0.002052 at standard pre-tax rates. No retries.

**Failed acceptance.** The model extracted four people, a child and entrapment, with no count conflict. It copied the panic-typed message into the cleaned summary, substituted the form’s “Knee to waist” for the message’s knee-level depth, and cited `report` instead of `report:description`. Semantic validation rejected the output. This was an evaluation run without a saved rescue case. Next: reproduce the failure offline and check cleanup, citation constraints and separation of form selections from extracted facts before requesting a second live run.

# FIRST-01 offline preflight — 29 November 2026

Verified that the real assessment adapter serialized the exact FIRST-01 fixture with the pinned mini model, strict structured output, storage disabled and a 5,000-token output ceiling. The in-memory HTTP transport captured one 6,718-byte request. This measures bytes only. Actual model output, token usage, cost and quality are pending the live test.

# Submitted rescue location — 29 November 2026

The owner retired the KK lookup after the pilot below. The assigned Volunteer navigates to the saved submission coordinates. The SOS can retain a Citizen’s landmark description. Admin sees the group-size discrepancy and the Volunteer can ask about headcount in chat. The local retirement migration preserves historical records.

# Historical KK landmark pilot — 29 November 2026 (retired)

- [x] Verified one, several and zero synthetic KK Mart matches against the same saved panic-typed SOS and confirmed Klang pin. In three rollback runs the worker produced the assessment through controlled FastAPI and the reviewer RPC matched the preview names and distances.
- [x] At 375 × 812, all three Admin results and Volunteer chat screens fit horizontally. Sending each landmark prompt added the expected message and removed the suggestion. Database tests verified assigned access and Citizen receipt. The two frontend production builds passed.
- [ ] Next evaluation is FIRST-01 with a separately approved provider-call budget. Live directory coverage, signed-in two-device acceptance and deployment remain pending.

# Volunteer chat questions — 29 November 2026

- [x] Local pilot. The Admin card flags the count discrepancy and unresolved landmark. In the assigned Volunteer’s chat, one tap sends a suggested question through the existing message command. The local database test verified both messages in the Citizen conversation, removal after send and restricted access. Test records rolled back.
- [x] At 375 × 812 in a touch-emulated browser, the controlled KK example showed both questions above the composer. Each tap added one outgoing bubble and removed its suggestion. Open the user app at `/dev/preview/volunteer-questions` to repeat the in-memory demonstration.
- [ ] Signed-in two-device acceptance. Nearby branch search remains a separate increment.

# Admin rescue priority — 29 November 2026

- [x] Local pilot. The Admin queue ranks pending SOS cases by proposed urgency and then submission time. Admin can keep the suggestion, record a reason for an override, or review an unassessed report.
- [x] Local PostgreSQL rollback checks covered queue order, reviewer access, override auditing and duplicate decisions. The saved mixed-language SOS returned High through the authenticated reviewer read across three monitoring scenarios. The controlled browser preview displayed High, 6–8 people, the cleaned message and the original.
- [ ] Evaluate the rules and text coverage on held-out multilingual reports. Real provider evaluation, hosted migration and signed-in end-to-end acceptance remain pending.

# Home layout — 28 November 2026

Local phone-width verification at 375 px confirmed that scrolling reduced the sticky header from 112 px to a 68 px navigation bar. Returning to the top restored search. Home showed rainfall and water level, the SOS, Preparedness, Map and Alarm shortcuts, and separate current and favourite warning groups. The expand control opened Map with its existing short fade. Hourly and seven-day forecasts retain their existing designs. Physical-device and deployment verification remain pending.

# UI redesign — first local increment

- 27 November 2026: Citizen, Volunteer and Admin controls share a blue palette. Role selection and the user app frame use centred alignment. Removed the visible Skip login links from role selection, authentication and protected-page prompts. Both frontend production builds passed and 38 access-flow tests passed. Physical-device verification is pending.

- Role selection uses side-by-side Citizen and Volunteer cards with existing Lucide icons. The existing radio controls and sign-in destinations are retained.
- The shared Preparedness page uses Before, During and After cards. The side menu groups destinations by role and offers a direct Call 999 dialler link.
- Guest bottom navigation shows Home and Map. Public Home provides Request rescue and a sign-in-to-track link that use the existing protected routes.
- The design references, remaining screens and build order are in the [redesign checklist](RESCUFLOW_REDESIGN_CHECKLIST.md). Physical-phone verification and deployment are pending.

# AI increment — 24 November 2026 (local only, partial)

The owner approved OpenAI in place of Gemini for the five-function local pilot.
See the [morning report](reports/2026-11-24-openai-morning-report.md) and
[execution ledger](reports/2026-11-24-openai-execution-ledger.md).

| Slice | Implementation / verification | Remaining acceptance |
| --- | --- | --- |
| SOS understanding, conflicts/unknowns | Authenticated FastAPI/Pydantic service and real SDK adapter; synthetic controlled checks | No real OpenAI calls or multilingual quality evaluation |
| Flood evidence | Timestamped, nearest-five/30 km selection and manual-file normalization; historical/freshness checks | Worker forecast/official-warning cache wiring incomplete |
| Persistence/worker | New migration applied locally only; jobs, leases, version guards, resource review and private reads; rollback SQL tests pass | No full local worker HTTP/DB or concurrent-session acceptance; no hosted deployment |
| Admin assessment | Normal SOS detail route contains the separate advisory panel; controlled tests/build/lint pass | No generated real AI result or live resource-review mutation tested |
| Volunteer preparation | Local assigned-mission UI and protected reviewed-resource adapter; 46 focused + 15 chat tests, local SQL role/version checks, controlled browser frame checks passed | No hosted deployment or live generated-resource/physical-phone acceptance; [viewing guide](reports/2026-11-24-volunteer-preparation.md) |
| Area briefing | Private separate-audience storage/read RPC only | Generator, trusted aggregate builder, UI, caching and evaluation not implemented |

Provider calls: **0**. Hosted mutations, push and deployment: **none**. The full
regression result, exact counts and viewing steps are in the morning report.
These AI-specific rows supersede the older unimplemented-AI row below; other
features retain their dated verification boundaries.

# RescuFlow current status — 23 November 2026

**24 November chat contrast follow-up:** shared Citizen/Volunteer message text now
inherits each bubble's foreground. Live computed-style checks passed for both role
frames; 25 focused chat/access tests and shared app build/lint passed. Mobile
emulation timed out; phone acceptance remains separate. [Viewing guide and evidence](reports/2026-11-24-chat-contrast.md).

This matrix supersedes the historical status sections below. Inspect source and the
[user-flow fixes report](reports/2026-11-22-user-flow-fixes-report.md) for the latest checks.
Implementation, hosted deployment, controlled tests and physical-device evidence
are separate. Latest local features: older-mission lookup (`36c3669`) and the dedicated chat redesign on `sos-tracking-ui` (viewing guide in the matrix below). The eight owner-approved follow-up fixes are documented in the [step-by-step report](reports/2026-11-22-user-flow-fixes-report.md) and [execution ledger](reports/2026-11-22-user-flow-fixes-ledger.md). No push or deployment.

**Regression follow-up, 22 November, 13:48 MYT:** the full shared frontend suite
passed **69 files / 317 tests**, no failures, skips or unhandled errors. Windows
Modern Standby interrupted earlier runs; a temporary keep-awake test wrapper
completed the unchanged isolated suite. Both builds/lint and 21 collector fixture
tests passed. [Results, diagnosis and remaining tests](reports/2026-11-22-regression-report.md).
The original late overnight report remains historical; no push or deployment.

**Earlier user-flow follow-up:** all eight fixes are local commits. Clean regression **81 files / 418 tests passed**, both builds/lint, 21 collector fixtures and new local SQL suites passed. A final Volunteer warning-link correction then passed 17 focused tests. The hosted map exception is recorded in the later follow-up below; chat and real-phone acceptance remain pending. See the viewing reports for exact boundaries.

**22 November historical profile/map follow-up (superseded by chat deployment below):** saved confirmation and contact cleanup, compact three-update Nearby, and hosted map migration are verified. **Only 202611220002 is now hosted**; 202611220001/chat remains absent. Live map showed all three ongoing pins. [Latest viewing guide and exact test boundaries](reports/2026-11-22-profile-nearby-map-followup.md).

**23 November overnight — partial:** only the approved chat migration is now hosted/recorded, with map retained. Chat race fixed; 13 closing chat tests and local security/concurrency checks passed. Browser verification stalled and returned after05:00; no two-account exchange, new labelled SOS journey or full regression completed. [Late report and viewing guide](reports/2026-11-23-0500-report.md). The older-mission lookup was subsequently fixed locally in `36c3669` (11 regression tests passed); see the [follow-up](reports/2026-11-23-older-mission-chat-followup.md). This earlier blocker was subsequently resolved: [real two-account chat and full SOS acceptance passed](reports/2026-11-23-live-chat-sos-report.md), 23 November 12:26–12:30 MYT.

## Current implementation and verification matrix

| Feature | Current position | Evidence / remaining acceptance | Where to view |
| --- | --- | --- | --- |
| Identity / onboarding | Firebase Google and email/password identity; private Supabase profiles; contact phone is deliberately unverified | Existing implementation retained. Both-method verification/reset email delivery and physical-phone regression not repeated overnight | Citizen / Volunteer sign-in and Profile |
| Volunteer approval | Trusted Admin approval; every approved sign-in goes directly Home; four-digit ID is operational only | 43 focused auth/eligibility tests passed; approved browser entry redirects Home. Approval-email delivery remains unconfigured; real-phone/current hosted revocation acceptance remains separate | Admin Volunteers; Volunteer sign-in |
| SOS / photos / Track | Original SOS saved through trusted commands; private uploads; automatic Track; saved Profile contact with request-only Edit | Historical live submission/progress evidence retained. Overnight Home summary matches an existing owned Track reference/status. That overnight run made no new SOS or mission writes; the subsequent 23 Nov live test created one labelled completed SOS. Saved-contact adapter/form checks passed; nonempty Profile contact prefilled live on 23 Nov and request-only synthetic override was verified. Concurrent retry/private-photo cross-account acceptance still pending | Citizen SOS, Home → Your rescue request, Track |
| Admin rescue views | SOS Queue, Live Ops, Missions and Dashboard now receive protected broadcasts + visible 15s fallback; recovery preserves drafts/filters | New controlled tests cover arrival/change/removal, hidden/resume/reconnect, denial/failure and deferred drawer recovery. Read-only browser entry checks; no live incoming status event generated overnight. Local change only | Admin SOS Queue / Live Ops / Missions / Dashboard |
| Admin Live Operations and shared GPS (15 December 2026) | Searchable active-case queue, live counts, map and selected-case review. An assigned approved Volunteer or the Citizen who owns an open SOS can opt in to share foreground GPS with SOS reviewers. Reviewers can follow either device and see fix time and accuracy. Fixes become stale after five minutes and leave the feed after one hour. The original SOS pin remains visible. | Local implementation and migration `202612150001`. Controlled frontend and disposable PostgreSQL tests cover movement, permission, pause, stop, expiry, authorization and case completion. A browser check with synthetic records and a simulated map SDK covered search, both follow controls, marker movement, and 1440 px and 390 px layouts. Hosted service and real-phone checks are pending. Foreground sharing attempts about six fixes per minute per participant and uses the existing Supabase and Google Maps services. Confirm Volunteer safety through a direct check-in. | Admin → Live Ops → select a case → Location status. Volunteer → Missions → Ongoing → Open mission. Citizen → Track → Open request. Choose Share my location and allow browser access. |
| Volunteer acceptance / progress | Canonical Missions with Available/Active/Completed; atomic server commands; Google Maps uses assigned saved destination | Historical same-request En route → Assistance in progress → Completed and automatic Citizen Track/Alerts evidence below. Older selected missions now use an independent targeted lookup (`36c3669`, 11 regression tests); new labelled live SOS acceptance and all stages/automatic Track passed 23 Nov. True simultaneous two-Volunteer claim and current hosted denial/privacy acceptance remain pending | Volunteer Missions / Map → Cases; Navigate |
| Assigned communication | Private trusted chat + safe phone handoff in Citizen Track and Volunteer Missions; completed read-only | Chat migration202611220001 hosted/recorded23Nov; 13 closing chat tests and expanded local SQL/concurrency checks passed. Real two-account live exchange and completed read-only history passed 23 Nov on TEST ONLY reference `9c3a5de5-c85e-4706-9517-2f6d6755a074`; hosted SQL confirmed two messages/two sender roles. Approved dedicated bubble-chat redesign is local, with 60 focused tests and desktop/375px browser bounds and Back context verified; [viewing guide](reports/2026-11-23-chat-redesign.md). New redesigned live test `68d0a97c-6539-4582-a609-3763d73bb45f` passed both-way automatic messaging, Back, long text, scroll preservation and outage recovery; [UX audit](reports/2026-11-23-redesigned-chat-live-ux.md) records the historical focus/input-border findings, now resolved by the [small fixes](reports/2026-11-23-chat-small-fixes.md) (25 focused checks and live send-focus checks for both roles). Actual calls, verified text zoom and physical-phone acceptance remain untested | Assigned request/mission → Message or Call |
| Volunteer case map | Available/ongoing safe summaries, coarse other positions, exact own assignment, status colours and own ring | 24 focused map tests/local SQL passed; only migration 202611220002 applied/recorded hosted. Browser verified three ongoing pins and accepted-case summary. Live own-assignment ring and physical phone pending | Volunteer Map → Cases |
| Home forecast | 92 towns on demand; existing four-town scheduled cache path; up to 24 upcoming hours (actual retained count shown) and seven daily forecasts | New visible refresh at fetched-time expiry, stale/failed retention/retry, hourly clock and area-race tests. Live Klang data loaded. No schedule/deployment changed or current scheduler log audit performed | Citizen / Volunteer Home |
| Official warnings | Selected town/district, Selangor statewide and KL matching; validated cached feed plus explicit browser Refresh latest; dated warning history | Admin now removes stale/expired cards on time, refreshes each visible minute, includes KL. Controlled positive/negative cases; live cached feed had no active warnings. Admin hourly forecast remains one-shot, separate from warning refresh | Home / Alerts; Admin Weather & Alerts |
| Nearby updates / shared town | 30 km nearest-five + View all, official warnings and fresh observations; dated last-known fallback and manual file reload; notification town unchanged | Prior GPS/shared-town evidence retained. Overnight KL label and Volunteer map link verified; selected town restored to Klang | Home picker / Nearby updates / Map / Alerts |
| Rain advisory | Fresh selected-town forecast ≥80% within next two hours; grouped and deduplicated | Existing controlled tests; qualifying scheduled live event and exact deployed advisory coverage still pending. Not a measured-rain alert | Citizen Alerts |
| Notification town sync | Settings and passive Citizen indicator distinguish saving/confirmed/failed/off; bounded preflight, retry and account/town guards | New race/timeout/recovery tests; live KL confirmed then restored Klang; read-only hosted preference matched Klang. No forced push or receipt resets | Citizen Settings; passive pending/failure notice |
| In-app SOS Alerts / web push | Shared five-second foreground SOS events, generic notices, Alerts event counts and Track affected-request counts; browser opt-in/sender path | Historical open Alerts sequence verified. Prior owner-confirmed Windows receipts retained as historical evidence; no new closed-tab or real-phone delivery check overnight | Citizen Alerts / Settings |
| Water level / measured rainfall | Manual JPS files and shared station pins/cards; missing observations remain unavailable, source timestamps shown | Collector fixtures passed overnight; no live scrape/file refresh, import or recurring retrieval. Source dates govern freshness; old data is not live | Citizen / Volunteer Map → Water level / Rainfall |
| Shelters | JKM flood-only manual PPS file, counts/source times/map focus/directions | Fixture checks passed; no new collection or deployment. Real-phone checks pending | Map → Shelters / PPS |
| Radar / rain forecast map | RainViewer observations and separate experimental Open-Meteo spatial forecast playback, within frame | Prior browser evidence retained; no new provider integration. Spatial numerical quota and renderer distribution/licence obligations remain unresolved; no flood-safe route guarantee | Map → Radar / Forecast |
| Flash flood forecast | Shared map layer shows forecast polygons with likelihood and MYT expiry, removes expired shapes, and opens with Peninsular Malaysia, Sabah and Sarawak in view. Home uses its Map shortcut for access. | Hosted function returned four polygons in the 29 November 2026 check, and the local browser confirmed tap details. The nationwide opening view was verified in the local browser. Model forecast is presented as regional research context. | Map → Flood → Flash flood |
| AI assistance / priority | Approved FastAPI/Pydantic/Gemini boundary; not connected | Contracts, deterministic priority policy, implementation and multilingual evaluation still required; not part of this run | About; future Admin enrichment |
| Release / infrastructure | Eight follow-up fixes committed separately, plus Profile/Nearby/map follow-up; no push. Only the later owner-approved map migration was applied hosted | Docker/local PostgreSQL now available: new chat/map SQL suites passed with fixture rollback. Two migrations applied via local SQL only, CLI history not recorded. Deno/Edge and hosted acceptance remain pending. Clean full frontend regression: 81 files / 418 tests passed; final Volunteer warning-link follow-up 17 focused tests passed | Git log; follow-up report; test catalogue |

## Next acceptance work (requires its own approved increment where applicable)

- [x] Separate Live Dispatch from SOS approval locally. Dispatch lists approved rescues waiting for a Volunteer and active assignments. Before acceptance, the selected case shows its Citizen's shared GPS and shared GPS from Volunteers on active missions. After acceptance, the map shows only the selected Citizen and assigned Volunteer. The confirmed pickup remains in the case details. Verified with synthetic cases in browser layouts at 390 px and 1440 px.
- [x] Provide an opt-in device distance check in the Volunteer case preview. This is a straight-line estimate calculated on the device. Road estimates are tracked below.
- [x] Keep consented GPS active during foreground navigation between rescue details and chat, with a Stop sharing GPS control in the signed-in app frame.
- [ ] Complete the pre-acceptance road estimate for eligible Volunteers. The existing case preview provides device-only straight-line distance.
- [x] Build the local live Citizen destination change. Migration `202612150003` requires a recent Volunteer and Citizen GPS fix and reserves a single traffic-aware route between them. A change in either position can trigger a refresh within the existing quota controls. Near-coincident positions skip the Google call. Keep the confirmed pickup as a map pin, and keep the deployed GPS privacy and request caps. Production rollout of this change remains pending.
- [x] Implement foreground turn guidance locally (16 December 2026). Migration `202612160001`, applied after `202612150003`, uses the saved SOS point for the road route and the Citizen's shared GPS for their separate marker. Volunteer Missions shows text turn instructions from Google Routes and a follow control with foreground device positioning. A 390 px browser fixture with synthetic GPS and a simulated route verified turn advancement, three pins, and weak and off-route GPS messages. The existing request limits still apply. The new migrations, Edge Function and web builds await production approval. Real-phone and hosted workflow checks are pending.
- [x] Build the local post-assignment route views for Admin Dispatch, Volunteer Missions and Citizen Track. The route uses a recent shared Volunteer GPS fix and the confirmed pickup. The map fits the route on first availability, and the estimate shows remaining road distance and calculation time. The browser holds the latest estimate in memory. Requests are throttled per mission and viewer role, so different roles can receive estimates at different times. PostgreSQL caps provider attempts at 100 per UTC day.
- [x] Enable Routes API on the existing billed RescuFlow Google Cloud project and verify the Compute Routes limit of 100 requests per day. Verified the restricted replacement key with a traffic-aware route between synthetic test points.
- [x] Activate hosted routing (15 December 2026). With explicit owner approval, applied and recorded migrations `202612150001` and `202612150002`, deployed the `rescue-route` Edge Function with the restricted server secret, and published both web builds. Verified both served bundles and an authenticated request with a labelled sample rescue and synthetic GPS. Google returned a 6.946 km route, an 820-second estimate, and a polyline. The sample rescue, generated Volunteer record, and temporary Firebase identity were removed. The deployed function rejected an unauthenticated request with HTTP 401. Signed-in browser rendering and real-phone GPS checks remain open.
- [x] Refine the local tracking workspace. Citizen Track and Volunteer Missions use a full-screen case view with Back and one map for the confirmed pickup, shared GPS and road route. Nearby pin badges separate visually without changing coordinates. Admin Live Dispatch leads with ETA, remaining distance, estimated arrival and calculation time. Both role previews were checked at 390 px for one map, full-height layout and return to the list. For a same-desk local test, use separate browser profiles and set a Chrome DevTools Sensors location on the Volunteer tab away from the confirmed pickup. Use a labelled sample rescue and keep both windows visible during GPS sharing.
- [ ] Verify the existing add-to-home-screen experience and foreground GPS permission, stale data, reconnect and stopping on actual phones. The owner chose the web app for both Citizen and Volunteer. Screen-lock and app-switch behavior should be tested and documented as browser limits.
- [ ] Extend private Citizen–Volunteer chat with separate Admin–Citizen and Admin–Volunteer conversations. Surface the appropriate conversation in each role's selected case and keep Admin-reviewed mission suggestions available to the assigned Volunteer.
- [ ] Verify a server-confirmed timeline for Assigned, On the way, Reached, Assisting and Completed. Add a private completion outcome that can include the safe destination and a short handover note, followed by optional Citizen feedback. Confirm the lifecycle migration and its impact on existing requests and notifications.
- [ ] Physical-phone sign-in, permissions, upload, layout, resume and Google Maps handoff.
- [x] New communication and case-map SQL/RLS/eligibility suites passed locally with rollback fixtures.
- [ ] Remaining existing local transaction/Edge suites and Deno checks; reconcile the two raw-applied local migrations with CLI history.
- [x] Chat migration202611220001 applied and recorded23November; map retained.
- [ ] Two-account chat, labelled full rescue flow, phone handoff and live own-assignment ring.
- [ ] Fix targeted lookup for older owned missions omitted by the100-row list cap; test foreground refresh/reconnect.
- [ ] Documented simultaneous Volunteer claim, pending/revoked denial and unrelated-Citizen/photo access checks.
- [ ] Authorised deployment and qualifying live rain-advisory/scheduler checks.
- [ ] Distinct closed-tab SOS/weather push and real-phone delivery checks.
- [ ] Resolve spatial-provider quotas and renderer distribution terms before release.
- [ ] Approval email configuration and delivery, AI contract/policy/evaluation when approved.

[Test catalogue](RESCUE_FLOW_TEST_CATALOGUE.md) maps reproducible checks to features.
The sections below preserve dated evidence and former status claims; they are not
an alternative current matrix. In particular, old 10 km, FloodHub, unconnected
rescue, old commit, and pending-progress descriptions are superseded above.

# Historical evidence and former status (preserved)

# RescuFlow status and verification checklist

## Shared selected town and current location — 21 November 2026

- Successful live recheck after owner enabled/allowed Geocoding API: real GPS
  and Google lookup selected Klang from PJ. Home, 24 hourly entries, seven daily
  entries, nearby radius, default map centre and default Alerts all used Klang.
  Hosted enabled-device weather preference was Klang before/after navigation.
  Home retained it; at375×812 no horizontal overflow. Physical-phone check remains
  pending; no new physical Windows delivery test was claimed. No app change needed.

- Earlier follow-up diagnosis: real GPS returned, but Google reverse lookup returned
  REQUEST_DENIED: Geocoding API not activated. Owner must enable it in the Maps
  key's actual project and allow it on the existing key. Current console account
  default was a different project; no Cloud settings changed. Clear provider
  errors implemented; 18 resolver/Header checks, build and focused lint passed.
  This provider setup blocker was resolved in the successful recheck above.

- Manual selection and explicit Home/Map GPS actions now use a shared reactive
  saved town. Home, town forecasts, default maps, Alerts and enabled weather push
  preferences follow it. Browser storage changes update other open tabs.
- Current-location resolver uses existing Google geocoder and verified supported
  town names; inaccurate/stale/unsupported/denied results keep the prior town.
  Late GPS cannot override a newer manual selection. Exact point stays in memory.
- Nearby warning browsing remains separate; selected-town notices are only
  acknowledged when that selected town is actually viewed. SOS files unchanged.
- 57 focused tests passed across resolver, map, shared store, Home/Header,
  forecast, Alerts/notice and original SOS location tests. Build/type and focused
  lint passed. Existing large-bundle advisory remains.
- Live Chrome: manual Klang→PJ updated Home's real forecast, default Alerts,
  map centre and hosted notification preference. Actual GPS request timed out;
  error stayed visible in picker and selection stayed PJ. Controlled GPS success
  passed; physical-phone and successful live-device GPS remain unverified.
- Picker fit at 375×812, width360, no horizontal overflow. No database migration,
  sender deployment, new schedule or continuous/background location tracking.
- [Data flow, checks and where to view](SHARED_TOWN_SELECTION_TEST_CASES.md).
## Nearby updates expanded to 30 km — 21 November 2026

- Live recheck after 17:15 MYT: current MET feed no longer names Petaling/PJ.
  Four nearby groups means no View all button. Opened actual Sepang warning at
  375×812 and reloaded PJ Alerts directly; hosted push town stayed Klang both
  times, Home stayed Klang, no overflow. PJ correctly showed no current match.
  Six controlled scope/expansion tests reran and passed. Current live PJ click
  and expanded-list check blocked by current feed contents, not reported as passed.

- Home combines official MET warning district groups and fresh elevated river or
  measured rainfall observations, sorted within 30 km of the selected town centre.
- Warning distances refer to the nearest covered verified town centre, not an
  official warning polygon. Duplicate bulletin/district groups are merged.
- Nearest five preview and inline View all/collapse verified in Chrome: five to
  seven to five rows. Petaling group included PJ, Shah Alam and Subang Jaya.
- At 375 px, no horizontal overflow; nearby list width320. Existing JPS freshness
  checks preserved. Notifications stay on the saved selected town when visiting
  another town's warning URL. No backend deployment or schedule change.
- 23 nearby/cache tests passed; notification scope and client regressions checked
  separately. Build and focused lint passed. Real-phone testing remains pending.
- [Data flow, tests and viewing guide](LOCAL_WEATHER_UPDATES_TEST_CASES.md).
## Local warning display, nearby readings and weather notifications — 21 November 2026

- Shared Home and Citizen Alerts use short structured town warning cards, with
  original national bulletin collapsed. Nearby uses actual 10 km from selected
  town centre, fresh elevated water and positive measured rainfall, source times.
- Real Klang card and fresh-reading empty state verified in Chrome; populated
  nearby list covered by controlled tests, not claimed live. 23 display/nearby
  tests passed; lazy data chunks preserved.
- Citizen in-app notice and selected-town browser push implemented. 12 focused
  notification tests and hosted rollback SQL tests passed; build/type/lint passed.
- Hosted migration 202611210001 and citizen-push sender deployed; existing
  one-minute job unchanged. Chrome permission enabled; real Klang warning accepted
  by push provider once. Second sender run kept receipt/attempt counts at one.
  Owner confirmed physical Windows receipt; closed-tab weather test pending.
  Real-phone delivery and Home Screen installation compatibility remain unverified.
- [Local display tests](LOCAL_WEATHER_UPDATES_TEST_CASES.md) and
  [Weather notification tests and viewing guide](WEATHER_NOTIFICATION_TEST_CASES.md).
## Official weather warnings in Citizen Alerts — 21 November 2026

- 29 November 2026 owner decision: Alerts shows only active official warnings for the town selected on Home. Expired warnings disappear and the client stops requesting archived warnings. Migration 202611280001 is already applied on hosted Supabase. No bulletin backfill is planned.

- 28 November 2026 local verification: A controlled Alerts test confirmed that changing the Home-selected town switches the compact, non-interactive previous warnings list. Applied the migration in isolated PostgreSQL and verified retention across refreshes, deduplication, older-write protection, and anonymous reads. Hosted migration and live history verification are pending.

- Selected-town/district matching, explicit statewide Selangor and Kuala Lumpur,
  current validity, 30-minute cache freshness and duplicate suppression implemented.
- Reads existing weather cache every minute while Alerts is visible; resumes on
  returning to the tab. Expiry removes cards without requiring another fetch.
- 28 focused tests and production build passed. Chrome verified a real active
  warning for Subang Jaya and KL, one card after reload, existing SOS cards and
  no horizontal overflow at 375 px. Real-phone verification remains pending.
- Hosted parser deployed with owner approval; one-off refresh verified at
  16:03 MYT. Klang live Alerts showed one valid warning. Existing 15-minute
  job active; no new schedule, migration, frontend hosting deployment or push.
- [Test cases, data flow and viewing guide](OFFICIAL_WEATHER_ALERTS_TEST_CASES.md).
## Shared Forecast layer integration — 21 November 2026

- Citizen Map and approved Volunteer Map → Flood → Forecast now use the real
  Open-Meteo ECMWF spatial rain layer. Twelve hourly frames, MYT timestamps,
  official palette, point mm/h readings and source update/run times are displayed.
- Playback is inside the shared frame and mutually exclusive with RainViewer
  radar. Closing/disabling cleans up the forecast's own tiles, requests, timers
  and listeners. Forecast markers/sample values are excluded.
- 50 focused tests across five files passed; production build and focused lint
  passed. Live Chrome verified Citizen autoplay, Volunteer last-hour seeking,
  point values, radar switching and forecast restoration. The real feed's
  minute-only UTC timestamp format has a regression test.
- Both roles fit at 375×812 with no page horizontal overflow; player bottom742
  remains above navigation. Desktop Volunteer frame containment also verified.
  No browser console errors in final checks. Real-phone acceptance remains pending.
- Local integration only: no deployment, provider key, database write or schedule.
  Experimental GPL-2.0 CDN renderer and unconfirmed spatial quotas remain limits.
- [Test cases, executed commands, data flow and where to view](RAIN_FORECAST_MAP_TEST_CASES.md).

## Malaysia spatial rain preview — 21 November 2026

- Owner-requested cleanup: removed region picker and the fixed rectangular
  rendering cutoff. Spatial reads now follow the viewport with two degrees of
  padding. Chrome verified playback, point inspection and keyboard panning;
  no console errors or failed tiles were recorded. First view used 20 spatial
  requests / 1.13 MiB; the four-frame/pan session used 79 requests / 4.63 MiB.
  Type checking and focused preview lint passed. Preview remains unintegrated.

- Isolated `/rain-spatial-preview.html` uses the existing Google Maps loader and
  real Open-Meteo ECMWF spatial files. No application navigation integration,
  new provider key, package installation, database write, deployment or schedule.
- Smooth raster tiles, 12 upcoming hourly frames in MYT, region zoom controls
  and point rainfall inspection implemented. Sabah and Sarawak point values and
  automatic playback verified in Chrome. Real-phone performance remains untested.
- First nationwide frame: 11 spatial HTTP requests / 0.57 MiB response bodies.
  Playback session: 114 requests / 6.13 MiB, no recorded request/tile failures.
- Spatial service numerical quotas and production guarantee remain unconfirmed;
  normal Forecast API limits do not establish a spatial transfer allowance.
  Experimental GPL-2.0 renderer distribution obligations need checking before integration.
- [Preview, data flow, source references and limitations](OPEN_METEO_SPATIAL_PREVIEW.md).

## Active flood PPS verification — 20 November 2026

- JKM flood-only manual importer and shared Citizen/Volunteer shelter cards are
  implemented locally. Collection at 23:33 MYT found 13 Selangor flood PPS and
  explicitly verified zero in Kuala Lumpur; Selangor source updated 23:28 MYT.
- Disaster type is not displayed. Cards show district/mukim, aggregate people
  and families, occupancy percentage, opening label and actual JKM update time.
  The source's over-100 percentages remain intact; no available-bed estimate.
- At 375 × 812, browser verification found 13 cards, no card/page horizontal
  overflow, and no disaster-type field. The KL selector showed a verified empty
  state. Invalid source records are distinguished from a genuine zero result.
- View on map collapsed the list, preserved keyboard focus on the visible
  expand control, and focused the correct shelter pin inside the app frame.
- Navigate opened Google Maps with title Your location to SK SG Binjai and
  destination 3.137499,101.438484, matching the source facility coordinates.
- Initial 36-test map regression run passed; final focused 27-test run after
  error-handling and compact-filter changes passed. Six collector tests passed.
  Production build passed. Lint exited successfully with three existing warnings;
  the existing large-bundle build warning remains.
- Signed-in Volunteer live-browser and real-phone checks remain separate from
  the verified shared-component tests and Citizen browser checks.
- Updates are explicit manual commands only. Source time and retrieval time are
  separate; any collection failure preserves the last successful complete file.
  No Supabase import, schedule, deployment or commit was performed.
- [Data workflow and manual command](JKM_SHELTER_MANUAL_UPDATES.md).

## Manual JPS rainfall implementation — 20 November 2026

- Shared Citizen/Volunteer rainfall layer now reads a manually replaced public
  file for 306 region-qualified history identities: 243 Selangor / 63 WLH.
- Latest manual collection at 21:59 MYT returned 305 numeric JPS-reported
  one-hour totals and one Unavailable entry (Empangan Semenyih U/S (F2)).
  Old timestamps, F2 names and blank gauge IDs remain preserved.
- In-app-browser verification at 375 × 812 rendered all 306 rainfall list rows,
  confirmed district filtering (22 Klang entries), missing values, default-hidden
  numeric pin labels, and no horizontal overflow. Tapping a station enlarged the
  map inside the frame and moved keyboard focus to the visible expand control.
- Positive values were checked in the browser: earlier Pekan Meru 26.0 mm at
  16:00 MYT; final fresh file Genting Peres (F2) 1.0 mm at 21:45 MYT.
- 32 focused app tests, five collector tests, and the production build passed.
  Real-phone and signed-in Volunteer live-browser checks remain pending;
  Volunteer map component tests passed and use the same map implementation.
- The Jave Setia (F2) table/history comparison differs for one sampled window.
  Display retains the explicitly labelled official table value with JPS-reported
  context; no calculated substitute or blanket accuracy guarantee is provided.
- Manual command and limitations: [rainfall guide](JPS_RAINFALL_MANUAL_UPDATES.md).
  No hosted data changes, deployment, commit, or scheduled retrieval performed.

## Manual JPS layer verification — 20 November 2026

Correction later on 20 November: the initial 4/63 count below was caused by
choosing missing timestamp placeholders. Selecting each station's latest valid
cleaned measurement now returns 67 readings / zero Unavailable, with actual
observation times 15:15–15:45 MYT. Chrome verified 67 numeric list rows. The six
collector tests pass, including trailing placeholders and preserved older dates.
The original run below is retained as superseded evidence.

- One explicit collection read all 67 verified station histories. The newest
  selected quarter-hour was 20 November, 15:30 MYT: four numeric readings and
  63 missing readings, preserved as Unavailable. No older values substituted.
- Citizen and Volunteer maps both rendered all 67 list rows in Chrome.
- Selecting Taman Desa Kemuning enlarged the map inside the app frame and
  revealed 1.98 m beside its pin. Other pin numbers remained hidden by default.
- The selected row did not open a details sheet. Keyboard focus moved to the
  visible expand control. No page horizontal overflow was measured.
- 28 focused application tests, five collector tests, and the production build
  passed. Lint exited successfully with existing warnings; the build retains
  its existing large-bundle warning. Actual pointer-hover and real-phone
  testing remain separate from the verified click/default-hidden behaviour.
- Data is a manually replaced local public file; no hosted Supabase changes,
  deployment, or scheduled retrieval were performed. See [manual update guide](JPS_MANUAL_UPDATES.md).

Updated 19 November 2026 during the owner-approved documentation cleanup.

## How to use this checklist

Read [AGENTS.md](../AGENTS.md) for current instructions and the
[instruction history](AGENTS_History.md) for past decisions. This checklist
records implementation and evidence separately. An unchecked acceptance item
can accompany an implemented feature when integrated verification is pending.

This update inspected repository files and the project conversation. It did
not query hosted Supabase, run application tests, or repeat browser checks.
Prior test results below are historical evidence, not a fresh environment audit.
Several README sections still describe earlier implementation stages.
Reconcile them with current code and this checklist before relying on them.

## Current baseline

Firebase Authentication supplies identity. Citizen/Volunteer and Admin React
applications use Supabase application data, private uploads, trusted commands,
and authorised live reads. The repository includes SOS, review, mission,
approval acknowledgement, weather, and notification implementations.

The latest inspected commit is `1f31207`, adding multi-agent guidance.
The working tree also contains substantial modified and untracked application
files and migrations. The running local app may include changes beyond that
commit. Existing hosted migrations must be inspected before any deployment.

## Feature status

| Feature | Implementation and deployment position | Evidence and remaining checks | Where to check |
| --- | --- | --- | --- |
| Identity and registration | Firebase Google/email-password and Supabase registration implemented. Registration setup was deployed in the earlier migration. | Prior SDK/security checks passed. Complete a current browser check for both methods, verification/reset emails, and real-phone registration. | Citizen/Volunteer sign-in and profile routes |
| Volunteer approval | Admin review and persisted approval acknowledgement implemented. Four-digit sign-in confirmation removed. Hosted application was requested and subsequently used in live Volunteer sessions. | Verify first acknowledgement, later direct Home login, rejection, and revoked/pending denial against the current deployment. Approval-email sending remains unconfigured/unverified. | Admin Volunteer review and Volunteer sign-in |
| Citizen SOS/photos | Trusted persistence, private photo uploads, and Track implemented. Hosted SOS submission worked in the live test. | Live TEST ONLY submission returned a reference. Repeat idempotent retry, photo retrieval/privacy, second-Citizen denial, and real-phone upload checks. | Citizen → SOS → Track |
| Admin SOS review | Reviewer-protected approve/reject commands and UI implemented. Hosted approval worked in the live test. | Test record approval observed. Recheck rejection, regular-user denial, audit attribution, and Citizen status propagation. | Admin → SOS Queue or Operations |
| Volunteer acceptance | Atomic acceptance and mission queue implemented. Hosted acceptance worked in Chrome. | Same test reference became Assigned to you. Concurrent two-Volunteer claim and pending denial need a documented integrated run. | Volunteer → Map → Cases |
| Mission sheet and directions | Bottom sheet, progress actions, shared frame, scrollbar fix, and Google Maps handoff implemented locally. | Live test opened the saved coordinates in Google Maps. Same assigned case reopened without horizontal scrollbar. Real-phone layout/navigation remains pending. | Volunteer → Track → Other flood emergency |
| Mission progress/Citizen Track | En route, Assistance in progress, Completed, and automatic Track updates implemented. Hosted migration was previously requested. | Full same-request browser run through all stages to completion remains unverified in the retained evidence. | Volunteer Track alongside submitting Citizen Track |
| Open-Meteo forecast | 92-location selector and forecast cache implemented. Four towns have the scheduled refresh path. | Prior live reads returned 24 hourly and 7 daily entries for checked towns. Recheck current schedule logs, outages, freshness, and town switching. Other towns fetch on demand. | Citizen/Volunteer Home |
| Official weather warnings | District-aware Home display and Selangor warning cache code exist. | Prior hosted schema read found the statewide column. Current sender deployment, freshness, district matching, and Kuala Lumpur coverage need an audit. | Home weather warning area and weather cache |
| RainViewer | Radar toggle, supported zoom, playback, attribution, and coverage state implemented. | Prior browser verification recorded. Recheck current coverage and phone controls. | Citizen Map → Radar |
| JPS water levels | 67-station Selangor manual file and shared Citizen/Volunteer Water level layer implemented locally on 20 November. Earlier three-station local Supabase pilot retained. | Corrected manual selection on 20 Nov returns 67/67 latest valid cleaned readings (15:15–15:45 MYT); trailing JPS missing placeholders no longer erase real observations. Actual observation dates remain visible; old/missing/unclassified readings have neutral icons. No recurring retrieval or hosted deployment. See [manual update guide](JPS_MANUAL_UPDATES.md). | Citizen/Volunteer Map → Water level |
| 80% rain advisories | Local forecast-handler/advisory code and Citizen Alerts UI implemented. | Controlled threshold, time-window, stale-data, selected-town, and duplicate tests passed previously. Deployment and qualifying live scheduled-event verification remain pending. | Citizen Home town picker → Alerts |
| SOS in-app notifications | Alerts derives SOS events from tracking history with subscription code. | Verify Admin approval and each progress event arrive while Alerts is open and Track is closed. | Citizen → Alerts |
| Closed-tab push | Migration, sender, service worker, credentials/schedule setup work exist. Browser opt-in was confirmed. | Current hosted configuration requires inspection. Actual receipt with the Citizen tab closed remains unverified. | Citizen Settings → SOS status notifications |
| AI assistance and priority | FastAPI/Pydantic/Gemini architecture approved. Connected SOS enrichment has no verified implementation evidence in this review. | Approve concrete contracts and deterministic priority policy, implement enrichment, verify failures, and evaluate multilingual messages. | Future Admin SOS enrichment view |
| Live flood forecasts | FloodHub integration files exist. | Current provider deployment, data validity and reuse remain unverified. Sample layers must retain their labels. | Citizen Map → Forecast |
| Active flood shelters | JKM flood-only manual file and shared Citizen/Volunteer cards and pins implemented locally. | 13 SEL / 0 KL verified on 20 Nov; compact phone layout, empty state, map focus and Google Maps destination checked. Manual data is current only as of its displayed source update time. Hosted deployment and real-phone checks remain pending. | Citizen/Volunteer Map → Shelters / PPS |
| Reproducible release | Earlier core commits exist alongside local changes. | Review diffs, verify migration/deployment state, reconcile documentation, and commit authorised changes as a known baseline. | Git history, Supabase migrations/functions, current checklist |

## Retained live test evidence

The project conversation records a labelled TEST ONLY SOS near Sunway Lagoon.

- Reference `6ce20028-c03e-469f-a358-42517b37ec44`.
- Citizen submission was acknowledged by the live backend.
- Admin approved that exact reference, and Volunteer accepted it.
- The mission sheet remained open and displayed Assigned to you.
- Navigate opened Google Maps with saved destination coordinates
  `3.07514819281614,101.60476287841796`. Google Maps resolved the public pin
  to 480, Jalan PJS 10/22, Bandar Sunway.
- After the scrollbar fix, the same assignment reopened in Chrome with the
  sheet and dimmed backdrop inside the shared app frame and no horizontal scrollbar.
- The record was left assigned at the end of the recorded check. Its current
  hosted state has not been re-read during this documentation update.

Local viewing routes, while the development servers are running:

- [Citizen Track](http://127.0.0.1:5173/track), signed in as the submitting Citizen.
- [Volunteer Track](http://127.0.0.1:5173/volunteer/activity), signed in as the assigned Volunteer.
- [Admin test case](http://127.0.0.1:5174/admin/operations/6ce20028-c03e-469f-a358-42517b37ec44), signed in as a reviewer.

## Next ordered acceptance checks

These checks are the next recommended verification sequence. This document
does not authorise new implementation, deployment, or commits.

- [x] Retained live evidence covers test SOS submission, Admin approval,
  Volunteer acceptance, and correct external navigation.
- [x] Retained Chrome evidence covers the same mission sheet after its frame
  and horizontal-overflow fixes.
- [ ] Inspect current hosted migration/function versions and the test case state.
- [x] Use the same request to advance En route → Assistance in progress →
  Completed while Citizen Track stays open. Record automatic updates and times.
- [ ] Reload both views and verify the completed state and ownership persist.
- [ ] Document pending/revoked denial, second-Citizen privacy, and two approved
  Volunteers racing to claim a separate labelled test case.
- [ ] Verify SOS events in open Citizen Alerts, then test closed-tab push separately.
- [ ] Run focused current checks, review local diffs, and capture the authorised
  code/deployment baseline. Update stale README sections.
- [ ] Deploy and verify rain advisories when authorised.
- [ ] Complete real-phone permission, upload, layout, resume, and navigation checks.
- [ ] Progress JPS data integration after reuse/recurring-access clearance.
- [ ] Implement and evaluate AI-assisted review after its contracts and policy are approved.

## Live progress verification — 19 November 2026

After documentation commit `fca87d8`, the same TEST ONLY request
`6ce20028-c03e-469f-a358-42517b37ec44` was verified through the local React
application against its live backend in Chrome.

- Volunteer Track initially showed Assigned to you.
- Mark en route changed the already-open Citizen Track row to En route.
- Begin assistance changed it to Assistance in progress.
- Complete mission changed it to Completed.
- No Citizen refresh or navigation was used between these three transitions.
- After these automatic-update checks, Citizen Track was reloaded. Completed
  persisted. Opening Rescue details showed all three dated progress events at
  19 November, 7:15 pm MYT, alongside the original receipt, approval, and assignment.
- The labelled test record is now Completed and remains in history.

These observations verify the integrated progress sequence and Citizen list
updates for this request. Concurrent claims, unrelated-account privacy, and
real-phone behaviour remain separate pending checks.

## Live Citizen Alerts verification — 19 November 2026

The earlier progress evidence was committed as `c7ca0bd` before this check.
A new labelled TEST ONLY request was necessary because the previous test SOS
had already reached Completed.

- New reference `d7627c6d-5fbf-4ecc-a1b2-8341f9bcbd29`.
- Address label TEST ONLY — live Citizen Alerts check, using a public map pin.
- Citizen Alerts remained mounted throughout. Citizen Track was never opened
  during the check, and the final browser inventory contained zero Citizen Track tabs.
- Admin approval appeared automatically as Your SOS was approved at 7:43 pm MYT.
- Volunteer acceptance appeared as A Volunteer accepted your SOS at 7:44 pm MYT.
- En route and Assistance in progress each appeared automatically at 7:44 pm MYT.
- Completed appeared automatically at 7:45 pm MYT.
- Every notification link was checked against the same new request reference.
  Alerts was neither refreshed nor navigated away from between the transitions.
- The new labelled test record remains Completed in the live backend.

This verifies open-app Alerts delivery for approval, acceptance, and all mission
progress stages. Closed-tab browser push remains unverified.

- 28 November 2026 — Home guide opens on the first visit for the current browser/profile and role. Returning guest Home verified without the invite. At 375 px in Chrome touch emulation, search and five Home sections shared 24 px gutters with no page overflow. Focused guide and Home tests and production build passed.
- 28 November 2026 — Home inline location search verified in Chrome at 375 px. An unmatched query showed no list. Selecting Shah Alam updated the header and map destination. All 18 focused search/location tests and production build passed. Device GPS was tested with controlled inputs.
- 28 November 2026 — Home conditions card reuses eight supplied weather scenes from the next hourly forecast. Verified the rainy scene at 375 px, white text, reduced-motion rain disabled, and matching blue header and continuation. Forecast/Home tests and production build passed.
- Home weather correction: first card uses nearby gauge evidence only. Browser verified unknown state without rain artwork at 375 px. Boundary tests and forecast integration passed, as did the production build.
- 28 Nov 2026: Local Home at 375 px displayed Open-Meteo current weather for Subang Jaya (03:00 MYT estimate), separately from both JPS values. Eight current-scene and forecast tests passed and user-web built. Updated location-forecast Edge Function awaits deployment; local development reads current conditions from Open-Meteo when the hosted response lacks the new field.
- 28 November 2026: Home daily forecast verified at 375 px with four rounded rows on expansion and seven after Show more. Hourly rain probability chart uses a blue gradient fill. Focused tests and build passed.

- 1 December 2026 — Volunteer Preparation now always includes general flood-safety reminders, with situation-specific additions from available original mission selections (emergency, depth and extra help). Admin-reviewed resource recommendations retain their existing access and review gates. No paid AI call, deployment or test suite run; full production build is blocked by an existing TypeScript error in src/test/AdminAiRoute.test.tsx:120 (unsupported exact option in getByRole). No errors were reported in the changed preparation files. Browser acceptance is left to the owner.

- 1 December 2026 — Added shared Home pull-to-refresh and interactive Map refresh for latest JPS observations. Live local refresh saved 66 numeric water/300 rainfall readings and replaced the historical peaks. 14 server and 34 UI checks passed; 375 px Chrome touch/keyboard/reduced-motion checked. Local collection only; no hosted deployment, schedule, AI call or assessment rewrite. See [refresh report](reports/2026-12-01-manual-monitoring-refresh.md). Full TypeScript build still has the unrelated AdminAiRoute.test.tsx exact-option error.

- 1 December 2026 — Refresh feedback simplified to an icon-only pull/loading state. Minimum loading cue 1.2 seconds, actual longer requests remain pending; Home collapses after completion and Map no longer shows the outcome banner. Screen-reader status and original reading timestamps retained. 25 focused tests and Vite bundle passed; 375 px controlled pending/completion checked without another upstream fetch.

- 1 December 2026 — Water-level gauge colours now come directly from gauge status, independently of parent-card variables. Normal uses green, Alert/Warning yellow, Danger red; the remaining track uses the matching pale colour. Missing readings stay gray even if a contradictory status arrives. Controlled Chrome checks at 375 px confirmed all five palettes, including Danger inside a gray parent, with no overflow. Vite bundle and focused gauge/Map tests passed. Existing freshness classification is unchanged.

- 1 December 2026 — Local PPS snapshot refresh and Citizen/Guest Home Nearby PPS card below warnings implemented. Considers all supported JKM active flood PPS, uses permission-granted GPS or labelled selected-town fallback, and shows nearest three with grounded occupancy context and Map/directions links. Latest live source listed four PPS (18:52 MYT). Private optional AI explanation contract and separate budget gate implemented and fixture-tested; no paid activation, hosted deployment or SOS budget changes. 11 Node, 11 Python and 26 focused React checks passed; 375px controlled browser flow verified. See [PPS implementation notes](../ai-service/PPS_RECOMMENDATIONS.md).

- 1 December 2026 — Added location-based measured water/rainfall Warning/Danger cards, approximate town-centre distance, severity icons, unread counts and deduplicated all-page in-app notices. Bell access now spans Home, Map, Alarm, SOS/Track, Settings and Volunteer pages. 43 focused checks passed; controlled 375/320 px browser flow verified and restored. Vite bundle passed; existing AdminAiRoute exact-option type error remains. No paid call, hosted deployment or new-category closed-tab push. See [notification report](reports/2026-12-01-monitoring-notifications.md).

- 9 December 2026 — Notification anti-spam rules implemented and locally verified: grouped 10 km water/rain/PPS transitions, 60-minute Warning cooldown, immediate new Danger, PPS50 feed-only, no duplicate signed-in station banners, selected-town guard. Database harness, sender25/UI41/shell-admin7 checks and both builds passed. Commits9997300/459a803/9bc9afd pushed. New migration/sender/Hosting activation blocked by automatic approval review pending explicit deployment approval; no real-device delivery claimed. See [grouping report](reports/2026-12-09-grouped-monitoring-notifications.md).

- 1 December 2026, 23:02 MYT — Nearest-PPS card now displays one facility. Approved one live gpt-5.4-mini call passed through the local private service: 233 input/32 output tokens, USD0.00031875 before tax, exactly one attempt and no retries. Model selected nearest + at_capacity for JKM8332; actual validated suggestion shown at 375px and cached for repeat viewing. Separate one-call allowance is exhausted, SOS budget/deployment unchanged. See [live PPS result](reports/2026-12-01-nearest-pps-ai-live.md).

- 15 December 2026 — Removed source branding from weather push body and in-app weather notification section; retained location, validity, update time and underlying source data/Home provenance. Offline real sender tests9/9 and weather/advisory UI tests15/15 passed; new source-branding tests were observed failing before the change. No hosted deployment, actual push, paid call or phone acceptance in this increment. Threshold-based flood-risk card/alerts and forecast browser-push extension remain proposed, not implemented by this wording change. Existing forecast advisory rule is >=80% within two hours, fresh15min forecast, grouped time windows; do not represent rain probability as flood probability or monitoring radius as predicted flood extent.

- 17 December 2026 — Basic CI added: GitHub push/PR/manual workflow builds both web apps and runs selected offline web/Admin tests plus Python fixture tests, with no credentials and network disabled during checks. Local builds, 74 web + 12 Admin + 301 Python tests passed. Broader existing UI failures recorded separately in docs/CI.md. No deployment, migration or paid AI call. First GitHub runner result pending.

- 16 December 2026 — Local Subang-only flood-risk/forecast checklist implemented on codex/flood-risk-forecast: explicit3rain/1water membership excluding Puchong; verified USJ gauge added; maximum eligible Home rainfall; canonical SQL risk + Home/Alerts card; dynamicdistance risk events; deduplicated upcoming-rain probability/window push; role-safe feed/worker routing. Local database actual Admin import/publish->Homeparser/outbox/sender path passed, 31sender/worker,51notification-riskUI,29Home/risk,25capture-validation,20manualparser tests and both builds passed. Phone375/320px with200% text/reducedmotion checked. Commitsdb14a97,d02bd31,8210651,dea5532,b53b918. No deployment/push/paidcall/hostedrecords; normal Home shows unavailable until backend activation and actual fresh evidence. See [implementation report](reports/2026-12-16-local-flood-risk-implementation.md) and [checklist](superpowers/plans/2026-12-16-local-flood-risk-and-forecast-alerts.md). Hosted migration/site/sender activation and physical Windows/iOS delivery remain pending by owner instruction.

- 17 December 2026 — Owner-approved scoped hosted activation completed: only202612090001+202612160002 applied with exact source/history checks, citizen-push deployed, Firebase site/worker/manifests verified. Unrelated route migration left unapplied; Admin collector unchanged by explicit owner choice. Signed-in hosted Admin published genuine rainfall and water revision6; Home at375px showed0.0mm/11.60m and Risk unavailable from incomplete fresh rain coverage. Zero risk alerts were correctly queued; no fabricated hazard/paidAIcall. Rain import used normalUI; newUSJwater UI import remains blocked by unchanged67-gauge validator, so verified source draft was prepared through existing trusted stage command then confirmed by actual AdminUI. Positive physical-phone push remains unverified. See [hosted activation report](reports/2026-12-17-flood-risk-hosted-deployment.md).

- 17 December 2026 — Scoped submitted-SOS route activation: applied only required route versions 202612150003 and 202612160001 atomically, then deployed only rescue-route. Exact source/history and final submitted target verified. Eight focused frontend tests and local database location/ownership harness passed. Signed-in assigned Volunteer test mission at 375px returned actual Google road route (1394m,335s,eight steps), showed simulated GPS movement/instruction and confirmed Stop sharing. Original test mission/status preserved. No paid AI calls or Firebase release. Physical iPhone GPS remains pending. See [route deployment report](reports/2026-12-17-submitted-sos-route-deployment.md).

- 18 December 2026 — Shared bottom navigation now has 16px bottom breathing room plus the device safe-area inset, with 82px base height. Map viewport uses the same height token. Isolated committed-source builds passed for both apps; 375px browser Home confirmed 82px nav, 16px bottom padding, 61px links and no horizontal overflow. Map geometry verified separately. Actual iPhone safe-area appearance awaits owner review. CI branch first GitHub run passed: https://github.com/chlocho11/RescuFlow/actions/runs/50204327597 .

- 18 December 2026 — Guest MET in-app popup enabled for the selected town with separate guest/town dismissal history; browser push remains authenticated. Five focused suites/35 tests and user production build passed. New guest tests added to basic CI. Phone-width Guest had no overflow; controlled visual popup automation stalled, so real warning/physical-phone popup receipt remains unverified. No hosted warning fixture, database migration, sender change or paid AI call. See docs/reports/2026-12-18-guest-weather-notices.md.

- 18 December 2026 — Integrated flood-risk-and-rescue-routing and guest-weather-notifications (including navigation spacing) into the main-based integration branch. Both builds, local SQL pipeline,32sender/worker,12Admin and301Python checks passed; expanded web run had one intermittent notice failure, isolated and complete-file rechecks passed. CI baseline now includes merged risk/notice checks. Local375px Home/controlledrisk checked. No deployment/paidAI/hostedwrites; original uncommitted edits untouched. See [integration report](reports/2026-12-18-combined-feature-integration.md).

- 19 December 2026 — Hosted refresh investigation: signed-in Admin rainfall capture succeeded (302 usable/4 unavailable) and genuine draft left unpublished. Forecast remains stale despite locally valid provider data and matching deployed source; exact server refresh failure is hidden by existing handling. Safe bounded diagnostics prepared locally; 2 diagnostic +9 forecast/advisory tests and user build pass. No deployment/publication/AI call. See reports/2026-12-19-weather-refresh-investigation.md; do not mark forecast fixed.

- 19 December 2026 — Deployed only authorised location-forecast diagnostics (v10). Logs confirmed database HTTP400; cache trigger uses NEW.area after rename to area_name, aborting forecast saves. Prepared guarded migration202612190001; local PostgreSQL reproduced42703 then verified corrected save, town routing, warning branch and preserved ACL/owner/security. Migration NOT applied pending explicit approval beyond function-only scope. Forecast remains unresolved hosted. No paid AI calls. See reports/2026-12-19-forecast-trigger-correction.md.

- 19 December 2026 — Forecast repair deployed: only guarded migration202612190002 applied (190001 cooldown migration preserved), only location-forecast diagnostics deployed. Four scheduled towns +Shah Alam return fresh current/24h/7day forecasts; hosted Home375px loads forecast, zero new forecast errors,17-trigger retired-field audit clean. Both builds and offline121web/12Admin/33sender/302Python +28capture/2diagnostic/localSQL regression pass. Original32 unrelated tracked edits untouched. No paid AI, SOS, publication, website release or Git push. See reports/2026-12-19-forecast-repair-verification.md. Physical-phone and unrelated source/network availability remain separate acceptance checks.

- Monitoring district filters: counted All areas/district buttons now shared across Water level, Rainfall and PPS, preserving station search and selected-state accessibility. UI and trusted cooldowns are independently keyed per dataset; existing 60-second same-dataset limit retained. Six monitoring UI,22Edge and disposable SQL independence/expiry/reviewer-permission tests passed; both production builds passed. Local desktop preview checked. No monitoring publication or paid AI call. Scoped activation requires only 202612190001_monitoring_dataset_cooldowns, monitoring-admin and Firebase Hosting.

- 19 December 2026 — Sender503 fixed by only guarded migration202612190003 (due.id→due.weather_delivery_id). LocalSQL reproduced/fixed42703 and preserved contract/cooldown/security;32sender/worker tests passed. Normal scheduled sender204; actual provider-confirmed receipts2MET+2risk+4forecast, zero eligible pending. Only queue function changed; no Edge/site deployment, paidAI, extra alert or manual retry. Device display remains separate. See reports/2026-12-19-notification-sender-repair.md.

- Klang local extension: explicit22rain/8water Klang-district membership, Bandar Klang representative Home gauge, unchanged thresholds/freshness/dedup and actual trigger distance. Both builds, catalogue checks, focused UI and disposable SQL-to-Home/sender regressions verified. No push/deployment/paidAI/hosteddata changes. See [local Klang report](reports/klang-flood-risk-local.md); migration190004 remains unapplied and must be re-audited before activation.

- 19 December 2026 — Station-card styling only: water/rain Warning uses pale yellow and Danger pale red, matching reading numbers and subtle static glow. Existing severity rules/layout retained; selected state and keyboard outline remain visible. User production build passed; controlled card preview at375px/reduced-motion verified colours, selected ring, focus and no overflow. Only WaterLevelCard.css changed; no push/deployment/data changes.

### Home saved-measurement display — 20 December 2026
- Fixed the Home-only 30-minute display cutoff. Reviewed locality membership and representative water gauge remain enforced; latest reporting-period rainfall takes precedence over older peaks. Missing observations stay missing; source zero remains zero.
- Removed Home stale/historical status wording; source observation date remains accessible and station details remain available on Map. Risk and notification freshness checks are unchanged.
- Public snapshot read confirmed Subang rain 0 mm and USJ water 11.95 m. Focused selector/render tests: 7 passed; user production build passed (source refresh retained its saved water snapshot). No hosted changes in this increment.

### Volunteer case priority and pre-accept details — 20 December 2026
- Confirmed hosted volunteer_sos_missions used the older assignment-only details projection, causing missing address/message before acceptance. Prepared 202612200001_volunteer_case_priority_details.sql to restore targeted approved-case details and include Admin-confirmed priority in mission/map responses. No contact fields added; eligibility and other-assignment isolation retained.
- Map shows High/Medium/Low priority legend, matching pin colours and cards for located cases too. Available/owned pin clicks open the existing mission detail flow; other assignments remain summary-only. Unknown priority is not fabricated.
- Verified 47 focused frontend tests, production user build and local PGlite execution of the migration covering selected location/facts, priorities, list privacy, approximate positions and rejected/unverified access. Hosted definitions inspected read-only; migration NOT applied, website NOT deployed, no paid AI calls. Phone/live authenticated acceptance remains a post-deployment check.

### Volunteer case filters and compact summaries — 20 December 2026
- Priority labels are toggle filters (including All), applied consistently to cards and map pins. Compact clickable cards show priority, mission status, emergency, people, nearest approximate town and straight-line distance. Full details retain the separate priority and status labels.
- Distances are explicitly from the selected town until the Volunteer requests device location; bounded fresh/accurate geolocation and denial handling preserve the town fallback. No exact unassigned location or route distance is fabricated.
- Verified 22 focused map/mission tests, including filtering, pin navigation, denied GPS and pre-accept details; user build passed. Frontend only; no migration, deployment, push or paid AI calls in this increment.
- Volunteer mission shelter suggestion implemented locally: accepted active missions rank published PPS by distance from the saved Citizen SOS point, reuse existing shelter ranking, skip closed/full listings, retain unknown-capacity/update-time context, and link Google Maps directions from SOS to shelter. Five focused tests and User production build passed. No AI, backend changes, push or deployment; existing main-chat edits untouched. Local branch volunteer-mission-shelter.

- Map asset recovery: confirmed obsolete shelter chunk returns HTML through Hosting SPA fallback. Added bounded one-time recovery for Citizen/Volunteer Map only; retains URL parameters, avoids offline/storage-blocked loops and never reloads SOS/mission forms. Seven focused tests and both builds passed; offline CI updated. Local fix only, release pending approval. No map API, data, key, backend or permission changes.

### Volunteer card alignment and clear entry action — 20 December 2026
- Equal-size priority filter buttons retain dimensions when selected. Plain white cards group priority/status separately from distance, use readable case titles, people/location icons and consistent spacing, and wrap at narrow widths.
- Replaced the invisible positioned overlay with a full-size semantic card link/button and visible View details & accept / Open mission actions. Owned cards link to the active mission; the existing trusted acceptance flow and atomic assignment remain unchanged.
- Verified 23 focused map/mission tests, including card taps, owned routing and removal of Accept after server-confirmed acceptance; production user build passed. No migration, push, deployment or paid calls. Unrelated working edits retained.
# SOS review increment — 20 December 2026

- Local Admin review highlights AI-assisted content and shows monitoring inputs as a source list with timestamps instead of an accuracy-like percentage. SOS reads the published rainfall and water payloads directly, or shows them unavailable. Admin build passed; 46 review and queue checks and 14 monitoring source checks passed. Live browser, real GPS and paid provider verification remain pending. Alert freshness rules are unchanged.
- Side-by-side pending queue committed locally. Priority extraction, generated volunteer reminders and the remaining Admin pages are not yet completed in this increment. No deployment, hosted writes or paid AI calls.

### SOS Review detail cleanup — 21 December 2026
- Selected-case review removes the left queue, places the AI-cleaned message and one clear priority summary first, and presents four monitoring checks with readable status colors and source/time details. Original description and photos are grouped at the bottom; the decision rail keeps its Citizen-facing note and Approve/Reject actions. Priority overrides are no longer shown; the trusted review command receives null priority values and uses the existing server-side suggestion.
- Admin build and lint passed; 57 focused assessment/review tests passed across six suites. This remains a local change: no hosted deployment or data writes. Signed-in browser, responsive-layout and real-device verification remain pending.

### Admin dashboard redesign — 20 December 2026
- Local overview places pending SOS, cases awaiting Volunteers, active missions and completed cases above a short priority-ordered queue and monitoring summary. Counts cover at most the latest 100 requests; links open existing workflows. Admin build and a focused status/count/order check passed. Browser sizing, hosted deployment and physical-device checks remain unverified. Existing alert freshness checks are unchanged.

### Admin visual refresh — 20 December 2026
- Local Admin navigation, dashboard, rescue workspaces, Volunteers, Weather and Monitoring were restyled for stronger contrast and readability. Mission details show a list and progress derived from the confirmed status; no transition or AI logic changed. Manual capture/import and publish remain in place. Monitoring hides the stale label while retaining freshness rules.
- Admin build passed; 9 focused dashboard/queue/mission tests and 13 monitoring/weather tests passed. Signed-in local desktop review covered dashboard, SOS, mission, map and monitoring controls without submitting decisions or publishing. Map loaded, but live movement, full publishing, narrow layouts and physical devices were not tested. No hosted deployment or data writes.

### Admin operations case pins — 21 December 2026
- The unselected operations map displays and fits confirmed submitted SOS locations from the existing approved/active case list, with clickable Google Maps pins. Signed-in local desktop view showed pins in multiple locations. The Admin build passed; focused case and live-location tests cover confirmed and unconfirmed coordinates. No hosted deployment or data writes.

### Admin warning districts — 21 December 2026
- Removed the Admin top alert bar. The operations map shades districts named in current MET rain/thunderstorm warnings using DOSM administrative boundaries; it does not imply a precise rain or flood footprint. The layer clears on expiry or unavailable data and shows warning times. Source and licence are recorded in `admin-web/src/features/weather/BOUNDARIES.md`.
- Admin build and 23 focused map/selector checks passed, including synthetic active, stale and expired warnings and polygon cleanup. Signed-in local map showed no active-warning shade and no header bar; no real active-warning event, deployment or data write was tested. The illustrative demo is not included in the application.

### Admin dashboard warnings — 21 December 2026
- Local dashboard separates Subang Jaya pilot flood risk from published water and rainfall observations. Only moderate/high risk and fresh Warning/Danger station observations appear; unknown or old inputs are unavailable rather than treated as no danger. The existing classification and freshness checks are unchanged.
- Admin build and three focused tests passed. Signed-in local desktop displayed unavailable states with current data; no live qualifying event, hosted deployment or data write was tested.
- Flood-risk heading no longer hard-codes the location; an elevated alert names the area returned by the trusted risk result. Current risk coverage remains the Subang Jaya pilot.

### Admin Data Source overview — 22 December 2026
- Renamed the Admin Weather & Alerts navigation item to Data Source. Removed the browser notification settings and activity feed from this page; the existing navigation notifications remain. Active MET warnings now show parsed affected districts as separate labels. Hourly forecasts are grouped under collapsible district rows, each explicitly tied to one supported representative town and loaded only when opened. Added visible MET Malaysia, Open-Meteo and JPS source links. Shelter remains in Monitoring data, as decided.
- Admin build and lint passed; seven Admin weather warning tests passed, including all-district warning labels and lazy forecast loading. Signed-in visual review, live warning/forecast checks and hosted deployment remain pending; no hosted data writes were made.

### Admin Mission detail refresh — 22 December 2026
- The selected Mission detail no longer shows the case list beside the map. Mission progress now sits above the map and names the assigned Volunteer when the reviewer-only lookup is available. The original submitted SOS point remains on the map, and two participant location cards show Citizen and Volunteer GPS state without claiming Live when data is stale or unavailable. Citizen and Volunteer conversations are visible together and retain their existing server-authorized read/send RPCs.
- Admin build and lint passed; nine focused conversation, map, and Volunteer-name tests passed. No live message was sent; hosted chat RPC availability, signed-in visual review, deployment and real-device layouts remain unverified. Migration `202612210001` for the reviewer-only Volunteer-name lookup remains unapplied to the hosted database; no hosted data or schema was changed.

### Admin mission conversations deployment — 22 December 2026
- Applied and recorded migration `202612210002` on the linked Supabase production project. Other pending migrations were not applied.
- A rollback-only check on an active mission verified Admin sends and Citizen/Volunteer reads and replies in separate channels; no test messages were retained. Local channel isolation/idempotency checks and five chat UI tests passed. Signed-in browser delivery and concurrent sends remain unverified; messages refresh while the chat is open.

### SOS monitoring labels — 22 December 2026
- Monitoring cards describe the actual location, warning, rainfall and water-level result with neutral, blue, warning and danger colours. Source details are expanded by default; previous warnings are not presented as active.
- Admin build and 13 saved-context checks passed. The existing component test could not run from the Admin workspace because its testing-library dependency is absent; signed-in visual review remains pending. No deployment.

### Single SOS monitoring view — 22 December 2026
- Removed the monitoring source tabs and show the assessment's preserved evidence, with readable result labels and source times. Evidence expiry after assessment does not relabel the historical finding.
- Limitation: the current saved-SOS worker analyzes only the SOS message; published weather is not supplied to the model, and the existing selector uses local monitoring files. Capturing the latest published monitoring data at submission and evaluating it in the AI pipeline remains unimplemented. Do not claim weather-aware AI processing.
- Admin build and focused component checks passed using existing user-web test dependencies. No hosted deployment or signed-in browser verification.

### SOS evidence guidance — 22 December 2026
- Removed the location-validation card from the concise evidence view. Decision guidance only indicates that monitoring context was recorded when an assessment contains usable supporting warning, rainfall or water-level evidence; it does not verify a report or recommend automatic approval.
- The desired 10–30 km match against manually published submission-time snapshots is not yet implemented. Existing checks use the AI worker's local source files, so no claim is made that current published warnings or readings were evaluated. Admin build and focused UI and guidance tests passed; no deployment or live browser verification.

### Submission-time monitoring matching — 22 December 2026
- Local migration captures the published rainfall and water revisions and official warning cache at SOS submission. Revisions are deduplicated across reports. The private worker selects stations within 30 km of a confirmed pin and warnings for an explicitly matched district; rainfall Warning/Danger uses the existing 11/30 mm per hour boundaries and water uses valid same-station thresholds. Published readings are retained regardless of age; official warnings still require a fresh, valid cache. Missing or ambiguous data is unavailable, not proof that conditions are safe.
- The matching is deterministic context for Admin review; the current AI model still processes the SOS message only. Old reports cannot be retroactively given a truthful submission snapshot. Published revisions consume database storage once per revision used by an SOS. Migration and worker deployment, live submission verification, concurrency testing and real-device verification remain pending. No provider spending or deployment was performed.
- Local snapshot isolation, lease authorization, rescue-save failure handling, Python matching/worker and Admin display tests passed; the Admin build passed.

### Submission-time monitoring deployment — 22 December 2026
- Applied and recorded only migration `202612210004` on the linked Supabase project; added its PostgREST schema reload notification. Cloud Run `rescuflow-sos-ai` revision `rescuflow-sos-ai-00008-jkg` receives 100% of traffic. Its image derives from the prior production digest and changes only the matching worker and adapter files, preserving existing dependencies and settings.
- A rollback-only live check verified snapshot capture and RPC role isolation. A single labelled synthetic SOS `ec80219b-550e-48b8-b97d-cf8f02f13cf8` completed the live queue, snapshot selection and authorized Admin assessment read. Its saved evidence included published rainfall, water and warning checks; one provider call cost USD 0.00059625 before tax. The test SOS remains under review. No existing records were deleted.
- Local migration and image synthetic checks passed; production health returned configuration ready. Signed-in browser and real-device verification remain pending. Pre-deployment SOS reports cannot be backfilled with reliable submission-time snapshots. Matching provides context and does not verify a report. The model still analyzes only its message; the monitoring match is deterministic.

### AI-assisted SOS review — 22 December 2026
- Local worker sends the redacted SOS message and only rule-classified warning/rainfall/water results to the existing single model call. AI selects a bounded review action; the displayed evidence explanation remains rule-based and never decides whether a report is true. Provider input and saved evidence checks are included in provenance validation.
- Admin shows the AI-suggested action and monitoring explanation, with rule-based guidance and any already-sealed evidence when AI fails. If evidence was never sealed, it remains unavailable. Existing reports without the new action use the fallback; original reports and Admin decisions remain available.
- Admin build, 137 focused Python checks and 18 focused Admin UI checks passed. No provider call, hosted deployment, live browser or phone verification was performed. The deployed worker remains on the prior message-only contract until an authorized deployment.

### AI-assisted SOS worker deployment — 22 December 2026
- Deployed Cloud Run revision `rescuflow-sos-ai-00010-cwj`, receiving 100% of worker traffic. It preserves the prior production image's dependencies and settings. The existing budget guard now accepts only the redacted message and three strictly validated classified monitoring results; unknown fields and unrecognized results remain blocked.
- An initial labelled test `df830975-6976-4350-aa6b-ac6feb5721d3` failed because the old guard rejected the new input before a provider call. The previous worker was restored while the guard was fixed. The corrected revision passed an isolated health probe and offline SDK/guard checks before traffic changed.
- A second labelled test `f4fafd70-70fd-4b42-9028-cec29ee4a90b` succeeded through the live queue with `message-evidence-v2`, four saved evidence checks and an AI-selected `review_promptly` action. An authorized Admin RPC read confirmed the success and the failed test's retained evidence for fallback. Both test SOS records remain under review. The two tests used one provider call costing USD 0.000816 before tax.
- 91 focused worker and budget checks passed. No signed-in browser or physical-device test was performed; the Admin frontend remains local. Matching is contextual, never proof of report accuracy or an automatic approval.

### SOS review wording — 22 December 2026
- The Admin review now explains rainfall, water level and official warnings separately, distinguishes missing data from no warning, and recommends manual review when evidence does not confirm the report. A development-only local preview uses isolated example data and creates no SOS record.
- Six focused UI checks passed; Admin build passed. No hosted changes, provider calls or live rescue records were created.

### AI worker recheck — 22 December 2026
- One labelled multilingual test SOS `fbf55ae3-2c09-474b-ad73-433f2cb55288` succeeded on the live worker in one attempt. It produced a cleaned message, four evidence checks and `review_promptly`; the authorized Admin assessment command returned the result. One provider call cost USD 0.000972 before tax. The test SOS remains under review. No signed-in browser or physical-device test was performed.

