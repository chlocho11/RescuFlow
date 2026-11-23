# RescuFlow OpenAI Overnight Integration Implementation Plan

> **For agentic workers:** After owner approval, execute task by task using the executing-plans skill, or subagent-driven-development where the executing conversation permits delegation. This side conversation does not permit agents or implementation. Checkboxes record actual completion, not intent.

**Goal:** Build a local first version of five AI-assisted flood/rescue functions, preserving the existing SOS, Admin approval and Volunteer mission workflow.

**Architecture:** Save the original SOS in Supabase first. A trusted local worker claims versioned analysis jobs, selects relevant flood evidence and calls an authenticated FastAPI service, which uses OpenAI and validates responses with Pydantic. Persist derived results separately; Admin reviews recommendations before Volunteers receive them. Browsers never call OpenAI or FastAPI directly.

**Tech stack:** Existing React/Vite/TypeScript, Firebase identity and Supabase; a narrow Python/FastAPI/Pydantic service, official OpenAI Python SDK and pytest. No replacement authentication, database, map provider or general-purpose agent framework.

**Spec:** This file contains the proposed scope and execution contract discussed with the owner on 24 November 2026. Read root `AGENTS.md`, `docs/RESCUE_FLOW_CHECKLIST.md` and `docs/RescuFlow_CP2_Architecture_Handover_v3.md` first. The handover's older Firebase application-backend assumptions do not override current Supabase architecture.

**Status:** PLAN ONLY. Creating this file authorises no implementation, paid calls, deployment, push or scheduled execution. The OpenAI provider change supersedes Gemini only after owner approval of this plan. Do not alter root instructions merely to create this document.

## 1. Exact feature scope

| ID | Function | Required output | Audience |
| --- | --- | --- | --- |
| AI-1 | Understand SOS descriptions | Concise summary; reported needs and vulnerabilities; supporting excerpts; unknowns | Admin |
| AI-2 | Detect missing/conflicting information | Form-versus-text conflicts and suggested clarification questions; never silently overwrite facts | Admin |
| AI-3 | Explain location-based flood context | Case assessment using selected, timestamped observations, forecasts and official warnings; explicit limitations | Admin |
| AI-4 | Recommend rescue resources | Bounded equipment/capability suggestions with report evidence, reason and confirmation needs | Admin, then assigned Volunteer after explicit review |
| AI-5 | Summarise a selected area | Report/status counts, outstanding reported needs, monitoring context, limitations and generation time | Admin; separate privacy-safe Volunteer briefing |

Citizen clarification messaging is not included: questions are suggestions for Admin. No chatbot, photo analysis, predicted flood extent/depth, guaranteed safe route, volunteer matching, related-report merging, automatic dispatch or new priority score. Existing review/progress statuses remain unchanged.

Resource recommendations are advisory, not an inventory or assignment. Do not invent quantities, equipment availability, qualifications or operational clearance. A nearby station does not prove water depth at a home; a statewide warning is not a precise inundation boundary.

## 2. Requirements and default permissions

| Requirement | Default for an input-free overnight run | If unavailable |
| --- | --- | --- |
| Repository and instructions | Inspect current branch/diff; preserve unrelated edits | Stop only affected edits; document conflict |
| Python/runtime dependencies | Use an isolated project virtual environment and existing package-management conventions | Record installation/network blocker; continue schemas/UI tests |
| Local Supabase/Docker | Reuse healthy local services; apply only new feature migrations locally after approval | Continue pure service/contract/UI tests; do not reset database |
| OpenAI API credentials | Check configuration presence only; never reveal values or read unrelated secret stores | Build adapter and controlled tests; real-provider check blocked |
| Paid-call permission/budget | **Zero paid calls until a numeric live-test budget is approved**; finding a key is not spending permission | Continue offline work; no silent fallback to another provider |
| Input data | Synthetic reports only; no existing real SOS content sent to OpenAI | Keep real-provider path unavailable, not fake |
| Model | Configurable `OPENAI_MODEL`; choose a supported structured-output model after checking official docs and approved budget | Do not guess a model ID or claim provider compatibility was verified |
| Browser accounts | Normal Citizen, approved Volunteer and authorised Admin sessions | Finish controlled tests; list live sign-in blocker |
| External monitoring evidence | Reuse existing authorised cached/manual data and source timestamps | Supply explicit missing/stale evidence; do not start JPS scraping/schedules |
| Hosted access | No hosted writes, migrations, deployments, push, billing or new schedules | Produce a separate deployment checklist |

The owner need not answer questions during the run for independent local work to proceed. Missing live access cannot be manufactured. Record blockers and continue other approved tasks.

Suggested server-only configuration names: `OPENAI_API_KEY`, `OPENAI_MODEL`, `AI_SERVICE_URL`, `AI_SERVICE_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Reuse an existing secure local Supabase credential source; do not copy keys into documentation or web builds. Generate a development service token locally only after implementation approval. Never place these secrets in `VITE_*`.

## 3. Overnight schedule and automatic working loop

Proposed window: **00:00–08:00 MYT**, on a date explicitly selected when execution starts. This is a time budget, not a guarantee that every stage will finish. A late start uses remaining time and reserves the final hour for verification/reporting. Do not invent a future scheduled start or continue to a different deadline silently.

| Time budget | Work | Gate before continuing |
| --- | --- | --- |
| 00:00–00:30 | Baseline, access checks, contracts and file ownership | Existing failures/blockers recorded; scope fixed |
| 00:30–02:00 | AI service and deterministic evidence selection | Contract/privacy/provider-failure tests pass |
| 02:00–03:30 | Local persistence and durable processing | Idempotency, lease, stale-result and RLS tests pass |
| 03:30–05:00 | Admin assessment and reviewed resources | Normal-route controlled tests pass; original report retained |
| 05:00–06:00 | Area briefings and integrated local workflow | Counts, privacy and context freshness verified |
| 06:00–07:00 | Evaluation and available live checks | Record real-provider/browser evidence separately |
| 07:00–08:00 | Regression, repairs, commits and report | No new feature starts; incomplete work marked clearly |

For each task, follow this loop without repeatedly requesting the same approval:

```text
READ current code and ledger
CHECK dependencies and authorization
WRITE a focused failing test
RUN and confirm the intended failure
IMPLEMENT the smallest complete increment
RUN focused tests, type/lint/build or database checks as relevant
REVIEW correctness, privacy, failure paths and normal entry points
IF verified: commit only owned feature files; record hash and viewing guide
IF recoverable: diagnose and repair, then repeat verification
IF access/input blocked: record blocker, mark dependent tasks blocked,
                        continue independent approved work
AT cutoff: stop feature work; report actual state, never pad time or fake success
```

This document is an execution workflow, **not an installed automation**. Starting at midnight requires the owner to start the main execution chat then, or separately authorise a supported scheduling action. No recurring automation is requested or created by this file. Do not promise unattended execution survives sleep, disconnection or session termination.

## 4. Shared contracts and security rules

Freeze these contracts before dependent parallel work. They are proposed requirements to approve with this plan, not existing API names.

### Case analysis input/output

- Input identity: opaque request reference, monotonically increasing input version and schema version.
- Inputs: submitted structured facts, bounded description and a trusted evidence bundle. Do not send names, IC, contact details, photo contents or exact rescue coordinates to the model. Coordinates stay in trusted spatial selection. Free text must be minimised/redacted before any approved external transmission; do not claim redaction is infallible.
- Output: `summary`, `reported_facts`, `conflicts`, `unknowns`, `clarification_questions`, `context_assessment`, `resource_recommendations`, `limitations`.
- Every interpreted fact/recommendation cites a supplied text excerpt or evidence ID. Reject absent/unknown evidence references. A valid excerpt is necessary but not proof that the interpretation is true.
- Store provider/model, schema/prompt version, input hash, evidence IDs/timestamps, generated time, processing duration and token usage where returned. Never log full prompts/reports.
- Validate bounds, enumerations, reference integrity, source type and cross-field consistency. Schema-valid model output can still be wrong; Admin review remains necessary.
- Empty/missing input, unsupported language, refusal, truncation, invalid output, timeout and provider error yield explicit unknown/unavailable states. No fabricated analysis or low-urgency fallback.

### Evidence bundle

- Use confirmed coordinates on the trusted side. Select station observations within 30 km, nearest first, maximum five per observation type.
- Current station evidence must be less than 30 minutes old; preserve older available readings only as explicitly historical context. Reject future-dated observations beyond a small documented clock tolerance.
- Match official warnings by existing selected town/district/territory logic and validity, not by a fabricated radius or warning boundary.
- Forecast context uses existing freshness policy and keeps future hourly periods separate from measured rainfall.
- Include original source and observation/issue/fetch times. Do not refresh observation time when merely re-reading a saved file.
- Area briefings use the selected town's mapped district or territory as the initial reporting boundary, clearly labelled; only confidently matched records enter area counts. Record unmatched records separately rather than guessing locations.
- Snapshot inputs at job creation; mark output as historical/outdated if relevant evidence has expired. Do not present an old briefing as current.

### Persistence and execution

- Proposed tables: `sos_ai_jobs`, `sos_ai_assessments`, `sos_ai_resource_reviews`, `area_ai_briefings`. Keep original SOS data untouched.
- Job states: `queued`, `processing`, `succeeded`, `failed`; eligibility/version checks occur in trusted transactions.
- Unique processing key: request reference + input version + analysis/prompt version. Claims use a bounded lease. Total automatic attempts maximum two; classify non-retryable errors and retain retry count after lease expiry.
- Call provider outside retryable SQL transactions. Configure transport timeout 30 seconds, total service deadline 45 seconds, concurrency one for the local pilot. Disable SDK retries if the worker owns retries.
- A lost acknowledgement can still cause provider charges twice: record uncertainty, never promise exactly-once external calls. Recovery must reuse a saved valid result where available.
- Old/late results must not replace a newer input or Admin-reviewed result. Resource review binds exact assessment/version; regeneration does not inherit review automatically.
- RLS/trusted commands: existing Firebase UID verification and reviewer/approved-assignee checks. No direct browser writes to analysis, jobs or review tables. Unassigned Volunteers and Citizens cannot read private Admin assessments.
- FastAPI is a private service interface, not browser CRUD. Verify service token and bound payload size (initial maximum 64 KiB); no permissive public endpoint or CORS-as-authentication.
- The local worker uses local Supabase only and explicitly allowlisted TEST ONLY records. Reject non-loopback database configuration in pilot runner.
- Local runtime configuration is not a hosted deployment: an Edge Function on hosted Supabase cannot reach a developer's localhost FastAPI. Do not describe hosted automatic processing as working after local verification.

## 5. File ownership and proposed layout

Re-inspect paths at execution because the main thread may have changed them. Do not overwrite another worker's edits. Lead reserves new migration names only after reading current history; never reuse an existing version or blindly run `db push`.

| Owner in main execution chat | Owned files/directories | Dependency/result |
| --- | --- | --- |
| Lead | Contracts, migration ordering, integration, `AGENTS.md` provider reference if approved, status/report docs | Freeze contracts before delegation; review complete workflow |
| AI service worker | New `ai-service/` | Pydantic models, OpenAI adapter, analysis endpoints and tests |
| Supabase worker | New feature migrations/tests and `scripts/ai-local-worker.py` | Private storage, safe claims/results/reviews and local worker |
| Frontend worker | New `admin-web/src/features/ai/`, `user-web/src/features/mission-resources/` | Validated UI adapters and bounded panels |

Lead owns integration edits to `admin-web/src/pages/LiveSos.tsx`, `user-web/src/pages/volunteer/LiveMissions.tsx`, and shared routing/CSS unless explicitly reassigned. No agent shares edit ownership of a file. A reviewer can replace a completed worker slot and defaults to read-only. Maximum four agents including lead; do not spawn from this side chat.

## 6. Task-by-task implementation and after-step actions

### Task 0 — baseline and access

Requirements: current instructions, clean knowledge of unrelated work, stable local test entry points.

- [ ] Read current source, status and architecture; inspect `git status --short` and recent commits without resetting anything.
- [ ] Create an execution ledger with start/end MYT, task states, dependencies, ownership and command evidence paths.
- [ ] Verify installed Python, existing virtual environments, Docker/local Supabase and frontend scripts. Check API configuration presence without printing secrets.
- [ ] Run a focused existing SOS/Track/Missions baseline and capture existing failures. Do not start two expensive full regressions concurrently.
- [ ] Confirm permitted provider/model from official documentation at execution time; do not write unverified price estimates or spend calls.
- [ ] Freeze contracts above. If required safety/design changes emerge, record the change for approval; continue independent approved tasks.

After this task: report ready/blocked capabilities and the first useful milestone. No app functionality is claimed. Baseline documentation can be committed separately if verified and authorised in the execution chat.

### Task 1 — real-provider adapter and validated assessment service

Create: `ai-service/pyproject.toml`, `ai-service/.env.example`, `ai-service/README.md`, `ai-service/app/main.py`, `ai-service/app/contracts.py`, `ai-service/app/openai_provider.py`, `ai-service/app/assessment.py`, `ai-service/tests/test_assessment.py`, `ai-service/tests/test_service_auth.py`.

- [ ] Write failing tests for malformed output, unknown evidence IDs, missing/conflicting facts, refusal, truncation, expired service credentials and provider timeout.
- [ ] Run tests and retain the intended RED evidence.
- [ ] Implement `/health`, authenticated `/v1/assess-sos` and `/v1/brief-area`; use strict bounded Pydantic contracts and an official SDK structured-output path supported by the selected model.
- [ ] Keep test-provider injection in the test harness. The normal app requires the real provider and shows unavailable when configuration is absent.
- [ ] Implement non-sensitive error codes and provenance; remove default prompt/body logging.
- [ ] Run Python tests and a local HTTP auth test. Real-provider smoke test is optional only when explicitly permitted budget and synthetic-input conditions are met.

```powershell
# From ai-service after isolated environment installation:
python -m pytest tests/test_assessment.py tests/test_service_auth.py -q
```

After this task: independently review provider/auth/failure handling; commit `feat(ai): add validated OpenAI assessment service`. View local health and authenticated test evidence using the README. A successful fixture test is not real OpenAI verification.

### Task 2 — deterministic geospatial evidence selection

Create: `ai-service/app/evidence.py`, `ai-service/tests/test_evidence.py`; read existing station/forecast/warning contracts rather than adding APIs.

- [ ] Test distance calculation, nearest-five limit, 30 km boundary, exact freshness boundary, future timestamps, missing coordinates and station/forecast type separation.
- [ ] Test town/district/territory warning matching and expired-warning rejection; preserve broad warning scope.
- [ ] Implement selection and stable evidence IDs in trusted code; feed only this bounded bundle to assessment.
- [ ] Test stale/all-missing input yields explicit limitations and never a claim of safe conditions.

```powershell
python -m pytest tests/test_evidence.py -q
```

After this task: commit `feat(ai): select traceable flood context for SOS assessment`. View synthetic evidence-selection tests; no change to live feeds or JPS retrieval.

### Task 3 — local jobs, storage and worker

Create: one lead-numbered local migration for the four proposed tables/trusted commands; `supabase/tests/sos_ai_security.sql`; `supabase/tests/sos_ai_jobs.sql`; `scripts/ai-local-worker.py`; `ai-service/tests/test_worker.py`.

- [ ] Write failing transaction tests: duplicate enqueue/claim, concurrent claim, lease recovery, two-attempt ceiling, uncertain response, stale completion and unrelated-user denial.
- [ ] Implement enqueue-after-durable-SOS with no network call in submission transaction. Preserve submission idempotency and receipt when AI is down.
- [ ] Add trusted read/review commands using existing reviewer eligibility and Firebase text UIDs; no `auth.users` UUID assumptions.
- [ ] Worker reads only local allowlisted synthetic jobs and uses bounded claims/service calls/result writes. Do not start a permanent scheduled service.
- [ ] Apply this new migration to local Supabase only using existing project workflow; never reset/recreate existing tables or erase records.
- [ ] Run rollback SQL tests and worker failure/recovery tests; verify no secrets/private report bodies enter logs.

After this task: commit `feat(ai): persist versioned SOS analysis jobs locally`. View local Supabase Studio and the ledger's synthetic references. Record any fixtures not rolled back. Do not claim hosted SOS now runs AI.

### Task 4 — Admin case assessment and explicit resource review

Create: `admin-web/src/features/ai/assessmentData.ts`, `AssessmentPanel.tsx`, `AssessmentPanel.test.tsx`, feature CSS. Modify actual `admin-web/src/pages/LiveSos.tsx`; do not wire only the legacy/sample `SosReview.tsx`.

- [ ] Write failing normal-route tests for queued/processing, valid result, unknown/conflict display, provider failure and denied read.
- [ ] Add a compact panel beside the original report: summary, source-linked facts, conflicts/questions, nearby context, resource suggestions and limitations.
- [ ] Keep original Citizen values visibly distinct from AI interpretations. Preserve existing manual approval/rejection during AI failure.
- [ ] Add a separate explicit review action for resource recommendations with version binding and confirmed server acknowledgement. SOS approval alone must not silently mark recommendations reviewed.
- [ ] Test reanalysis invalidates prior recommendation review, retry is bounded, stale evidence labelled and no fake current context is shown.
- [ ] Verify mobile/narrow overflow, keyboard/focus and no global app-frame regression.

After this task: run focused Vitest, Admin type/build/lint; commit `feat(admin): review evidence-based AI case assessments`. View Admin → SOS Queue → labelled test request. Keep the live browser column pending if no reviewer session exists.

### Task 5 — Volunteer preparation resources

Create: `user-web/src/features/mission-resources/resourceData.ts`, `MissionResources.tsx`, `MissionResources.test.tsx`. Integrate into `user-web/src/pages/volunteer/LiveMissions.tsx` through the lead.

- [ ] Write tests for approved assigned UID access, pending/unassigned denial, unreviewed suppression, resource version change and completed mission display.
- [ ] Implement read-only reviewed suggestions in the existing mission sheet. Show reason and confirmation needs; do not claim available equipment or instruct unsafe entry.
- [ ] Keep Navigate, progress, chat and mission lookup behavior intact, including older missions.
- [ ] Verify narrow frame, long text and enlarged text; no body-level overlay or horizontal scrollbar.

After this task: focused tests/build/lint; commit `feat(volunteer): show reviewed mission resource guidance`. View Volunteer → Missions → assigned synthetic mission → preparation section. No reviewed result means an honest unavailable/not-reviewed state, not sample equipment.

### Task 6 — selected district/territory briefings

Create: `ai-service/app/briefing.py`, `ai-service/tests/test_briefing.py`, `admin-web/src/features/ai/AreaBriefing.tsx` and tests. Add a small Volunteer briefing component under `user-web/src/features/mission-resources/`; lead chooses the existing normal-route map/home insertion without unrelated redesign.

- [ ] Test server-counted totals, status categories, ambiguous-area exclusion, no cases, stale/missing evidence and previous-briefing labelling.
- [ ] Scope briefing by selected town's district/territory, not all Malaysia; display boundary label and input window. Counts come from trusted code, not model arithmetic.
- [ ] Generate on explicit local request; cache by area and input/evidence hash. Do not call OpenAI on each render or start a new recurring schedule.
- [ ] Volunteer input is a separate aggregate-only projection excluding names, contacts, exact coordinates, original descriptions and individual identifying details. Do not generate a private Admin briefing and merely hide fields client-side.
- [ ] Model output cannot introduce unsupported counts, readings or warning coverage. If no evidence exists, return insufficient information.
- [ ] Verify each role sees the correct projection and a generated timestamp distinct from evidence times.

After this task: Python/frontend/privacy tests; commit `feat(ai): add evidence-backed area briefings`. View Admin area briefing and the Volunteer privacy-safe panel for the same district. Record exact normal route in the execution report.

### Task 7 — evaluation and complete local workflow

Create: `ai-service/evaluation/reports.jsonl`, `ai-service/evaluation/expected.jsonl`, `ai-service/evaluation/README.md`, `ai-service/tests/test_evaluation.py`.

- [ ] Prepare 60 synthetic reports: 40 development and 20 held out. Include English, BM and mixed/Manglish, conflicting counts, missing details, limited mobility, malicious instructions and all-missing flood evidence.
- [ ] Keep held-out expectations fixed before prompt tuning. Document the author-generated nature and limited size of this dataset; do not treat it as a representative clinical/operational benchmark.
- [ ] Run deterministic checks for output validity, supporting evidence IDs, spatial selection, numeric consistency and privacy. Measure extraction and unsupported-claim rates only for actually executed provider results.
- [ ] Without budget/key, mark model-quality/latency/cost evaluation blocked; fixture success cannot supply those metrics.
- [ ] With separately approved access, run a bounded synthetic provider sample first, inspect usage, then use only the remaining allowed call budget. Stop calls on quota/permission errors or budget exhaustion.
- [ ] Use the local normal flow: labelled Citizen SOS → persisted job → valid assessment or explicit failure → Admin review → Volunteer acceptance → reviewed resources → existing progress through completion. Check original SOS unchanged.
- [ ] Test a service outage, repeated submission, expired evidence, unrelated role, two claims and a late older analysis result.
- [ ] Re-run existing Track/chat/Missions tests and both frontend builds/lint. Attempt real browser checks through normal signed-in entry points; record concrete blockers without impersonation or synthetic production success.

After this task: commit evaluation/tests separately from feature code. View labelled records and test reports. No hosted full-flow claim unless a separately authorised hosted run actually occurred.

### Task 8 — final verification and morning handoff

- [ ] Inspect combined diff and ownership; ensure secrets, real identifiers and unrelated edits are unstaged.
- [ ] Confirm all required focused checks; run one full frontend regression if time permits and report whether it finished. A historical green run is not a fresh full regression.
- [ ] Update `docs/RESCUE_FLOW_CHECKLIST.md` with separate implementation/local/controlled/provider/browser/hosted/phone columns or explicit equivalent labels.
- [ ] Write the ledger, viewing guide and morning report. Include hashes, actual tests/counts, source-data limitations, blockers, remaining access needs, records left behind, estimated/actual provider usage and next deployment steps.
- [ ] Commit verified documentation/evidence; no `git add .`, push, deploy, billing change or hosted write.
- [ ] Stop at the agreed deadline. Do not mark blocked/incomplete functionality complete to match the schedule.

After this task: deliver a short owner-facing report linking evidence and each normal page. State explicitly whether any real OpenAI request was made and whether hosted users can use the integration.

## 7. Verification commands and evidence rules

Use the existing project test runner for Windows frontend checks. Confirm actual new test paths before execution; these files are planned, not already implemented.

```powershell
# Existing rescue-flow guard tests:
./scripts/test-user-web.ps1 -TestFiles @(
  'src/pages/citizen/SosForm.test.tsx',
  'src/pages/citizen/Track.test.tsx',
  'src/pages/volunteer/LiveMissions.test.tsx',
  'src/features/rescue-communication'
) -OutputDirectory 'docs/reports/evidence/openai-overnight/rescue-regression'

# After new tests exist, include their exact feature paths in a separate run.
npm --prefix user-web run build
npm --prefix user-web run lint
npm --prefix admin-web run build
npm --prefix admin-web run lint

# From ai-service:
python -m pytest tests -q
```

Record command, start/end MYT, exit status and assertion counts. Keep RED evidence and final GREEN evidence separate. Redact secrets, synthetic-token values and private fields before committing logs. Do not save screenshots showing IC/private real profiles. Label provider mocks, local HTTP checks, live OpenAI responses, live browser checks and physical-phone tests distinctly.

Proposed quality gates: no unauthorised reads/writes in security tests; all controlled cases reject unknown evidence IDs and preserve original SOS; no silent fallback to invented output; all relevant deterministic checks green. Human-reviewed live output quality remains a separate result with sample size, not a guaranteed 100% safety claim.

## 8. Blocker handling

| Blocker | Continue with | Record as blocked |
| --- | --- | --- |
| No API key/budget | Service adapter, schemas, fixtures, UI, local workflow | Real OpenAI response, latency, usage and quality |
| No Docker/local DB | Pure service/contract/UI work and SQL tests authored | Migration execution, RLS/transaction verification |
| No browser sign-in | Controlled route tests/builds | Citizen/Admin/Volunteer live acceptance |
| Browser automation stalls | One bounded recovery/fresh-tab attempt, then alternate supported tool if available | Real browser proof; do not spend the whole run repeating a failed connection |
| New external source unavailable | Existing cached/manual source adapters and missing-data tests | Newest live context; no scraping expansion |
| Time running out | Finish current verified slice, regress and document | Remaining feature tasks |
| Provider unavailable/limit hit | Failure-state tests and prior stored-result display | Fresh live generation; no fallback-provider spending |

Do not send emails, messages to real users or push notifications as a side effect of AI tests. Isolate synthetic workflow notification delivery using the existing test environment controls; do not disable shared production services to achieve this.

## 9. Morning report template

```markdown
# OpenAI overnight report
Run date/window (MYT):
Branch and final commit:
Authorization boundaries followed:

| Feature | Local implementation | Controlled checks | Real OpenAI | Live browser | Hosted | Where to view |
| --- | --- | --- | --- | --- | --- | --- |
| AI-1 SOS understanding | | | | | | |
| AI-2 Conflicts/unknowns | | | | | | |
| AI-3 Geospatial assessment | | | | | | |
| AI-4 Reviewed resources | | | | | | |
| AI-5 Area briefing | | | | | | |

Commits and checks performed:
Failures repaired and unresolved issues:
Provider calls/tokens/cost actually observed:
Synthetic records left behind:
Data-freshness and privacy limitations:
Access needed from owner:
Next deployment steps (not executed):
```

## 10. Owner approval and main-chat handoff

Review this file before implementation. A main-chat approval can authorise local tasks while keeping paid calls and hosted operations excluded. No credentials are required just to approve local development.

Suggested main-chat instruction:

> Read `docs/superpowers/plans/2026-11-24-openai-overnight-integration.md` and current `AGENTS.md`. Reconcile any main-thread changes, show material deviations before implementing, then execute the approved local tasks. Use OpenAI instead of Gemini; synthetic data only. Commit each verified feature; do not push, deploy, alter billing, write hosted data or spend paid API calls. Record access blockers and continue independent tasks. Reserve the final hour for regression and reporting. Confirm the exact MYT run date and cutoff before starting a timed run.

The main executor must not interpret this quoted instruction, this file's existence or a previous overnight approval as new execution permission. The owner must submit approval in the execution chat. If a real API test budget or deployment exception is later granted, record its exact limits in the execution ledger.
