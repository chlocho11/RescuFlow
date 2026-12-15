# AGENTS.md — RescuFlow CP2 development guide

Consolidated on 19 November 2026 with owner approval.

## Purpose and sources

RescuFlow is a Sunway University capstone, **An AI-Assisted Geospatial Platform
for Real-Time Flood Monitoring with Integrated Victim Reporting and Rescue Coordination**.

- This guide contains current approved development instructions.
- [Status and verification checklist](docs/RESCUE_FLOW_CHECKLIST.md) records what
  is implemented, deployed, tested, and pending. Inspect the actual source and
  environment before making current-state claims.
- [CP2 Architecture Handover v3](docs/RescuFlow_CP2_Architecture_Handover_v3.md)
  supplies detailed requirements. Current owner-approved decisions in this guide
  supersede its older platform and authentication assumptions.
- [Instruction history](docs/AGENTS_History.md) preserves the previous guide.
  CP1 objectives and requirements apply except where the owner approved changes.
  Distinguish owner approval from supervisor approval.

## Architecture and repository boundaries

- `user-web/` uses React, Vite, and TypeScript for Citizen and Volunteer.
- `admin-web/` is the separate desktop-first React Administrator application.
- Firebase Authentication supplies Google and email/password identity and sessions.
- Supabase PostgreSQL is the application database. Supabase private Storage,
  trusted Edge Functions/database commands, and authorised Realtime updates
  provide application persistence, uploads, commands, and live updates.
- Python, FastAPI, Pydantic, and OpenAI are the approved dedicated AI boundary
  (owner-approved provider change, 24 November 2026). The current AI increment is
  local only; provider spending and hosted deployment are not authorised.
  Implementation and evaluation status belongs in the checklist.
- Google Maps JavaScript API supplies maps. Browser geolocation is foreground.
  Volunteer navigation hands off to Google Maps using the assigned rescue location.
- The owner retired the historical Flutter prototype on 15 December 2026.
  Its source is available in Git history at `3a183ca` under `mobile/`.
- Preserve legacy Firebase records/files and rollback references. Rollback after
  Supabase writes requires reconciliation. Billing changes, resource deletion,
  and disabling shared services require their own authorisation.
- Use simple feature-oriented folders and shared code only where reuse exists.
  Additional databases, frameworks, and services need a concrete requirement.
  Keep within agreed free-tier quotas and explain relevant costs.

## Identity, roles, and onboarding

- Firebase UID is authoritative. Role selection supplies navigation intent.
- Citizen and Volunteer support Firebase Google and email/password sign-in,
  Firebase email verification, and password reset.
- Never collect a Google password in RescuFlow, create custom password mappings,
  or automatically merge matching-email accounts. Direct account collisions to
  the existing sign-in method. Secure linking requires its own approved increment.
- Collect full name, IC number, and contact phone after authentication as required
  by the existing onboarding contracts. Phone is unverified contact information.
  Citizen access must not be gated by phone verification.
- Volunteer applicants remain pending until trusted Admin approval. Enforce
  approved UID-linked eligibility at the server boundary.
- Owner instruction, 22 November 2026: send every approved Volunteer login
  directly to Volunteer Home (or a safe mission intent), including first approval.
  Do not show an approval/ID confirmation interstitial or require acknowledgement.
  Both sign-in methods follow this flow; pending/rejected users remain blocked.
- The unique four-digit Volunteer ID is an operational identifier. The owner
  removed ID confirmation from sign-in. Approval email delivery requires a
  configured sender and actual delivery verification.
- Admin uses Firebase identity with trusted reviewer provisioning for each
  protected capability. No public Admin signup or client-assigned reviewer role.

## Rescue workflow and AI rules

1. Validate and durably save the original SOS and confirmed location before
   acknowledging receipt. Preserve idempotent submission and private uploads.
2. Admin reviews the original report and any available enrichment, then approves
   or rejects through trusted commands.
3. Eligible Volunteers accept approved cases atomically. Only one Volunteer can
   own an assignment. Enforce ownership and permitted transitions server-side.
4. Use the implemented sequence `under_review → approved → assigned → en_route
   → assistance_in_progress → completed`, with `rejected` as the Admin rejection
   outcome. Processing status for AI is a separate concern.
5. Citizen Track must reflect confirmed server state and authorised live updates.
   Show an unavailable state when saving or loading fails.
6. Volunteer mission sheets stay within the shared app frame. Google Maps
   directions use the saved assigned location. Do not invent ETA or route safety.
   The current Decline action dismisses a case for the current view. Persistent
   decline, release, and reassignment policies require a separate decision.

Trusted Supabase application commands orchestrate authenticated server-to-server
AI processing. Browsers must not call OpenAI or FastAPI directly. FastAPI handles
AI processing rather than application CRUD, authentication, approvals, or missions.

Preserve original facts separately from enrichment. Validate output with Pydantic
and semantic checks. Keep Admin review available after AI failure, expose unknown
values, and never fabricate summaries or assign low urgency as a failure fallback.
Prefer one primary analysis call per SOS input version with bounded retries and
idempotent orchestration. Final priority must be deterministic, explainable, and
owned by one trusted engine. Priority weights and AI contracts require approval.
Plan the roughly 50–100-message multilingual evaluation with a held-out subset,
synthetic identifiers, and extraction, hallucination, latency, and usage reporting.

## Security and data integrity

- Firebase UIDs are text. Do not assume Firebase users exist in Supabase
  `auth.users` or map directly to UUID-valued `auth.uid()`.
- Verify Firebase project, signature, audience, issuer, expiry, and email
  verification at trusted boundaries. Preserve the existing disabled/revoked-user
  checks and trusted `role: authenticated` claim provisioning.
  That claim grants API access, while application tables determine eligibility.
- Use restrictive RLS, private buckets, trusted commands, and database
  transactions. Authorise roles, ownership, eligibility, and transitions server-side.
  Enforce any approved availability requirement when its persistence is implemented.
- Keep IC/certificates, contact data, precise locations, and raw SOS private.
  Keep IC out of browser persistent storage, public models, fixtures, and logs.
  Public map views must use deliberately limited public-safe data.
- Keep uploads private with server-side ownership, size, and content validation.
  Reuse current feature-specific upload limits and contracts. Avoid permanent
  public download URLs.
- Keep service-role keys, provider secrets, and service credentials server-side.
  Never print or commit them or place them in `VITE_*`.
  Firebase web configuration and restricted Maps browser keys are public configuration.
- Deduplicate external side effects and keep them outside retryable transaction
  callbacks. Preserve consistency across failures, retries, and concurrent requests.
- Authenticate FastAPI service calls and bound payloads, retries, and concurrency.
  CORS alone does not authenticate a service. Minimise sensitive logs and AI inputs.

## Maps, external data, notifications, and accessibility

- Preserve the approved Citizen/Volunteer frame and reference designs. Support
  narrow phones, touch, enlarged text, focus, keyboard and screen-reader access.
- Request geolocation permission in context and handle denial, timeout,
  inaccuracy, stale positions, and resume/reconnect.
- Distinguish mission state, reported position, measured observations, forecasts,
  and official warnings. Display source, timestamps, missing data, and staleness.
- Verify source access, reuse terms, quotas, coverage, and freshness for external
  integrations. Retain the 15-minute data-fetch target where authorised.
- Keep JPS integration within its approved pilot/manual scope until reuse and
  recurring retrieval are cleared. Forecast context must retain forecast labelling.
- The approved rain advisory checks a fresh fetched forecast for at least 80%
  rain probability in an hourly period within the next two hours for the selected
  town. Group consecutive qualifying hours and deduplicate the same rain period
  across refreshes. Show advisories in Citizen Alerts first and skip stale/failed
  fetches. Scheduled town coverage and deployment status belong in the checklist.
- In-app updates are core. Web push supplements them with browser permission
  and tested device support. Do not claim closed-tab delivery without evidence.
- Foreground location and external navigation do not guarantee continuous
  background GPS, flood-safe routes, offline operation, or native push parity.

## Scope and working process

Prioritise the approved rescue and flood-monitoring requirements. Government
dispatch integration, autonomous AI rescue decisions, legal identity verification,
non-flood disasters, offline/PWA operation, and guaranteed background GPS remain
outside core scope. Chat, ratings, saved addresses, account role switching, and
other prototype extras need explicit scope approval.

For each authorised increment, inspect current code and relevant requirements,
explain consequential decisions, make the smallest complete change, and verify
through normal entry points. Preserve unrelated edits. Continue authorised work
without repeatedly requesting the same permission.

- Run focused type/build/lint, interface, database/RLS, transaction, or AI checks
  appropriate to the change. Verify real browser/mobile behaviour when relevant.
- Report what changed, what was actually tested, remaining limitations, and a
  short guide showing where the owner can view the result after each increment.
- Keep implementation, deployment, controlled tests, live-browser tests, and
  real-phone tests distinct in status reporting.
- Use clearly labelled test data for live workflow checks and report records left
  behind. Preserve existing records and avoid presenting samples as live readings.
- Keep commits small and meaningful. Commit or deploy only within owner
  authorisation. New work requires an authorised increment. Do not infer
  authorisation from an old checklist or historical task-specific amendment.
- Owner instruction, 21 November 2026: make a separate local commit after each
  completed and verified feature/function. Keep unrelated features in separate
  commits. This standing commit permission does not authorise pushing or deployment.
- Keep the status checklist current and preserve historical evidence with its date.
  A rendered screen or a passing isolated test alone does not establish completion.

## Multi-agent development

The owner authorises the lead agent to delegate to subagents when doing so
will improve task completion. Use one agent for small or tightly coupled
changes. Use up to four agents total, including the lead, when the
environment supports it.

### Roles

- Lead — understand the request, inspect current implementation, define
  shared contracts, assign work, integrate changes, and verify the complete
  user flow.
- Frontend — implement assigned Citizen, Volunteer, or Admin interface work.
- Backend — implement assigned Supabase schemas, functions, storage access,
  and server-side validation.
- Reviewer — review correctness, security, regressions, and relevant tests.
  Default to read-only review. Report findings to the lead.

Choose roles to fit the task. Do not create unnecessary assignments merely
to use every agent slot.

### Planning and file ownership

Before parallel work begins, the lead must briefly state each agent's task,
owned files or directories, dependencies, and expected result.

- Give each edited file one owner at a time.
- Agree on shared types, API responses, and database contracts before
  dependent implementation begins.
- Assign shared routing, configuration, styling, and migration files
  explicitly. The lead owns integration changes unless delegated.
- If another agent needs an owned file changed, coordinate with its owner
  before editing it.
- Preserve pre-existing edits and other agents' work. Inspect the current
  file before modifying it. Never revert unfamiliar changes.
- Coordinate database migration names and order through the lead.

Agents may work in the shared workspace with separate file ownership.
Use isolated worktrees when overlapping changes require isolation.
The lead coordinates integration.

### Verification and reporting

Each implementing agent reports its changes, checks performed, results,
and unresolved issues. Run focused checks appropriate to the assignment.

The lead reviews the combined changes and verifies the feature through its
normal entry points. Individual agent success does not establish that the
integrated user flow works.

Keep user updates concise. At completion, explain what changed, what was
verified, any remaining limitations, and where the owner can view it.

### Existing boundaries

Delegation follows all existing project requirements and owner approvals.
It does not expand task scope or grant additional permission to commit,
deploy, change hosted data, expose private information, or send messages.

The lead remains responsible for the final result and any required approval.
