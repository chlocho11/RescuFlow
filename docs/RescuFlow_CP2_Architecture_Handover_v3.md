# RescuFlow CP2 Architecture Handover v3

## Superseding owner-approved backend amendment — 4 November 2026

Implementation update: the owner authorised setup/code/deployment/commits after
the initial planning decision. Registration now uses deployed Supabase Edge
Functions, private buckets and PostgreSQL RLS. Existing registration data/files
were copied and verified, with Firebase originals retained. Live SDK/SQL security
tests passed; browser/phone acceptance is pending. See `../supabase/README.md` and
the setup checklist for exact current scope. Later Firebase-current statements in
this historical baseline are superseded for registration only.

The owner confirmed Firebase Authentication with Supabase for the application
database, private files, trusted application commands and realtime updates.
See [Supabase migration decision and hands-on guide](Supabase_Migration_2026-11-04.md).
This supersedes conflicting Firestore/Firebase Storage/Node Cloud Functions
platform choices throughout this historical baseline. Firebase Google and
email/password authentication remain as amended on 25 October; Firebase UID stays
the identity key. Supabase PostgreSQL replaces Firestore, not a parallel database.
Edge Functions/database transactions take over application orchestration, atomic
locking and deterministic priority ownership; FastAPI remains dedicated to AI
processing and does not take over general CRUD. No feature is implemented by this
decision, and no supervisor approval is implied. The existing Firebase registration
deployment remains current until migration is tested and cut over explicitly.
All privacy, human validation, eligibility, concurrency and browser constraints
remain applicable. Read the amendment before interpreting older technology names.

Reviewed: 9 October 2026  
Approved and updated: 12 October 2026  
Status: Owner-approved architecture baseline. The owner-approved Google sign-in amendment dated 25 October 2026 at the end of this document supersedes earlier phone-OTP requirements. No supervisor approval is implied.

## Authority and decision labels

This handover records the architecture direction supplied in `RescuFlow_Codex_Architecture_Review_Prompt.md`, the architecture review, and the owner's approval on 12 October 2026, including the locked authentication amendment. It does not imply that the proposed services exist or have been deployed.

- **LOCKED DECISIONS:** owner-approved architecture and authentication direction. These supersede earlier technology assumptions, but do not silently waive CP1 functional requirements.
- **RECOMMENDED REFINEMENT:** review recommendation awaiting approval; not an owner-confirmed implementation decision.
- **IMPLEMENTATION DETAILS STILL TO BE DECIDED:** deliberately unresolved contracts, policies, parameters or choices.
- **OBSERVED:** verified repository/source facts, not implementation promises.

CP1 remains authoritative for objectives and requirements. Explicitly approved CP2 changes may replace technology choices; affected requirement acceptance criteria must be recorded. This document is the current detailed technical source of truth for CP2. Repository-level AGENTS.md provides concise implementation guidance and references this handover. Owner-approved platform and authentication amendments supersede conflicting CP1 implementation assumptions; supervisor acceptance is not asserted. No implementation is authorised by these documentation updates.

## Phase 1 review verdict

**Viable with explicit refinements and requirement amendments.** The web migration preserves structured SOS intake, operational maps, admin validation, atomic mission acceptance and realtime status updates. It weakens native background location and notification behaviour. Those limitations must be visible in the report and user experience.

| Finding | Consequence | Recommended response |
| --- | --- | --- |
| CP1 requires push notifications; the proposal makes them supplementary | In-app updates alone do not satisfy CFR7, VFR5, VFR11 and SFR5 | Owner approved supplementary browser push; document the CP1 amendment and supported device matrix with the supervisor; do not mark these MUST requirements fully satisfied by listeners |
| CP1 assumes a Flutter mobile client and Android/iOS compatibility | Browser support replaces native OS compatibility; older iOS push requirements conflict | Owner approved the platform direction; record the change and revised acceptance criteria with the supervisor |
| Browser pages may be suspended or discarded | Volunteer position and tracking can become stale after screen lock, app switching or external navigation | Foreground tracking only; show freshness and resume/reconnect explicitly |
| CP1 phone/password and Volunteer ID/password differ from the approved OTP-only design | Owner-approved amendment resolves the provider mismatch | Use Firebase Phone Authentication for both roles; Volunteer ID is operational only; record this CP1 deviation |
| FastAPI adds a second backend runtime | Deployment, IAM, validation and contract testing add work | Keep one narrow analysis service; do not duplicate Firebase's application API or database access |
| Pydantic validates structure, not truth | Plausible hallucinations can remain schema-valid | Evidence, unknown values, cross-field checks and admin review remain necessary |
| Triggers can be duplicated and out of order | Repeated Gemini calls, stale enrichment and duplicate notifications | Idempotent processing claims, input versions and conditional result writes |
| AI might exceed CP1's three-second response target | Waiting for analysis would delay SOS acknowledgement | Persist and acknowledge independently; measure AI completion separately |
| External flood data availability is unverified | Planned overlays may be impossible with assumed sources | Investigate access, terms and freshness early; do not invent live feeds |

## 1. Project purpose and unchanged objectives

RescuFlow is an AI-assisted geospatial flood monitoring and rescue coordination capstone. Its purpose is structured intake of rescue requests, shared flood/case mapping, prevention of duplicate volunteer responses, explainable prioritisation and human operational validation.

Citizen, Volunteer and Administrator remain distinct roles. AI assists understanding; it does not approve emergencies, assign responders or dispatch government services. Flood-only and internet-dependent scope remains unchanged.

## 2. Current development status

**OBSERVED on 9 October 2026:**

- The repository contains AGENTS.md, the reviewed 105-page CP1 PDF, the v2 technical handover, DESIGN.md and `/mobile`.
- Recent commits include Flutter initialisation, Riverpod/go_router shell, role selection/login placeholders and Flutter web preview support. The latest inspected commit is `baa329d` (`chore: enable Flutter web preview`).
- The working tree already contains uncommitted Flutter auth pages, registration draft state, tests, dependency changes and documentation changes from the interrupted UI increment. These pre-existing edits are preserved.
- `/mobile` uses Flutter/Dart, flutter_riverpod, go_router and file_selector. Source includes role selection, Citizen/Volunteer login/signup, preview OTP, Citizen password setup, Volunteer local document selection and preview completion routes.
- These are UI previews: any four digits advance preview OTP; no Firebase authentication, SMS, account creation, document upload or approval is implemented. Draft data is in memory. Local filename selection is not an upload.
- No `/user-web`, `/admin-web`, Functions implementation, FastAPI service or Firebase project configuration files were found in the inspected repository. This does not prove that no external Firebase project exists.
- AGENTS.md and v2's statements that CP2 has not started are historical and need correction.

No Flutter tests or application launch were rerun during this review. The interrupted increment has no newly established completion/visual verification verdict. Its source must not be represented as production-ready authentication.

## 3. Why the architecture was refined

**LOCKED DECISION:** active Citizen/Volunteer development moves to a mobile-first web application; Python becomes the AI-processing runtime.

Expected benefits are URL-based access without app installation, common React/TypeScript frontend tooling across roles, and a focused Python validation/evaluation environment. These are architectural rationales, not measured productivity results. The owner's supplied direction does not document a supervisor-approved change or quantified development-time saving.

The trade-off is weaker background execution and an additional backend runtime. Rewriting working UI consumes time; retaining Flutter development in parallel would double that cost. Do not maintain two active implementations.

## 4. CP1 architecture and alignment

CP1 §3.3 and Table 5/technology table describe Flutter Citizen/Volunteer clients, a React+Vite admin client, Firebase services, Node.js Functions, Gemini and external map/flood/weather sources. CP1 §3.4 Tables 6–9 and §3.6 describe required behaviour.

| CP1 reference | Preserve or amend |
| --- | --- |
| CFR1, VFR1: role selection before auth | Preserve in user-web; role choice is navigation intent, not permission |
| CFR2–3; §3.6 pp.71–73: phone verification and phone/password login | Approved CP2 amendment: Firebase phone number + OTP for registration and future login; no separate Citizen password |
| VFR2–4; pp.76–78: IC/certificates, approval email with ID, ID/password login | Preserve documents, approval and ID issuance; approved amendment replaces ID/password login with phone OTP. Firebase UID must link to an approved Volunteer profile |
| CFR4, CFR8: permission and automatic GPS capture | Browser permission/accuracy/error states required; no automatic permission grant or invented location |
| CFR5–6, VFR6–7: weather/flood/case maps | Preserve with web map APIs and verified data |
| CFR9: realtime SOS status | Preserve via authorised listeners; status tracking does not necessarily require continuous GPS |
| VFR9: GPS navigation | Recommend external Google Maps directions/navigation plus foreground location; document handoff and validate acceptance |
| CFR7, VFR5, VFR11, SFR5: push notifications | Explicit amendment needed for supplementary, browser-dependent push |
| SFR1: automatic external data retrieval every 15 minutes | Preserve planned cadence unless approved otherwise; integrations and permitted collection methods remain unresolved |
| SFR2–3: Gemini classification; score from severity, people and location | Preserve; retain location as an unresolved scoring consideration, not silently remove it |
| SFR4, VFR8: mission locking | Preserve secure transactional enforcement |
| NFR1: normal responses within 3 seconds | Define and measure relevant requests; asynchronous AI avoids making model latency the submission response |
| NFR2: password security and HTTPS | Preserve intent using an appropriate identity provider and secure password hashing where applicable; do not store reversibly encrypted passwords |
| NFR3/5: 99% availability and surge handling | Remain targets; architecture alone does not establish compliance |
| NFR4: first-time SOS submission within 3 minutes | Preserve and test including auth, permissions and error recovery |
| NFR7/8 (WANT): Flutter practices; Android 8+/iOS 13+ | Replace Flutter maintainability with React/Firebase/Python conventions; propose a tested browser/OS matrix rather than claim identical support |

The prototype mentions chat, ratings, saved addresses and role switching; their existence in Figma does not automatically expand MUST scope. Existing schema/status inconsistencies still require resolution.

## 5. Latest CP2 architecture

**LOCKED DECISIONS**

- `/user-web`: React + Vite + TypeScript, mobile-first Citizen/Volunteer.
- `/admin-web`: separate React + Vite + TypeScript, desktop-first Administrator.
- Preserve `/mobile`; discontinue active Flutter feature work.
- Firebase Authentication, Firestore and Storage remain identity, database and upload infrastructure.
- Citizen registration/login uses Firebase Phone Authentication (phone number + OTP), with no separate password login.
- Volunteer registration/login also uses Firebase Phone Authentication. After authentication, collect required profile information, email and IC/certificates; the applicant remains restricted in `pending` until Admin approval.
- Approval generates a unique Volunteer ID as an operational/business identifier, never a Firebase login credential. Operational access requires the authenticated Firebase UID to link to an approved Volunteer profile.
- Node.js Cloud Functions own secure application/event logic, transactions, notifications and scheduled operations.
- Python + FastAPI + Pydantic is the dedicated AI-processing service; Gemini supplies structured understanding.
- Prefer one primary Gemini analysis call per SOS. Final priority is deterministic and explainable.
- Admin validates operations. Save original SOS independently of AI success.
- Browser location during active usage; no guaranteed native-quality background tracking.
- Realtime in-app updates are core; push is supplementary where supported, subject to the CP1 amendment noted above.
- Offline/PWA capabilities are optional future work, not core.
- No additional database, Redis, RAG, vector store, LangChain, custom ML or extra services without a demonstrated requirement.

**RECOMMENDED REFINEMENT:** keep deterministic priority calculation in Node.js Functions. FastAPI returns validated analysis only. This prevents two independently evolving priority engines and lets waiting-time recomputation run without another AI request.

## 6. Before versus after

| Area | CP1 / existing prototype | Proposed CP2 |
| --- | --- | --- |
| Citizen/Volunteer | Flutter/Dart mobile | React/TypeScript responsive web |
| Admin | React+Vite web, planned | Separate React+Vite+TypeScript web |
| Auth/data/files | Firebase, planned | Firebase, retained |
| Application logic | Node.js Functions, planned | Node.js Functions, retained |
| AI calls | Within Functions, planned | Private FastAPI service calls Gemini |
| Validation | Unresolved | Pydantic plus semantic/application checks |
| Priority | Inconsistent AI-generation wording; no formula | Deterministic Functions engine; no final weights yet |
| Location/push | Native-oriented expectations | Foreground location and qualified browser push |

## 7. Architecture decision rationale and alternatives

Two frontend apps are appropriate: they have different workflows, layouts and release needs. Two backend runtimes are justified only by a narrow Python AI boundary, not by general CRUD separation.

The simpler alternative is Node.js Functions calling Gemini with TypeScript validation. It would remove FastAPI deployment and an HTTP boundary while preserving the core objectives. It is technically sufficient. However, the owner specifically proposes Python/FastAPI/Pydantic; retain that direction, with its additional cost explicit. Reconsider only if that service demonstrably threatens the delivery schedule; do not silently remove it.

Avoid routing every Firebase operation through FastAPI or Functions. Authorised realtime reads can use the browser SDK and rules; privileged writes belong in Functions.

## 8. Recommended repository structure

**RECOMMENDED REFINEMENT; no directories created by this review:**

```text
/docs                 CP1 sources and approved CP2 handovers
/mobile               preserved historical Flutter prototype
/user-web             Citizen + Volunteer React/Vite/TypeScript
/admin-web            Administrator React/Vite/TypeScript
/functions            Node.js application logic and backend tests
/ai-service           Python/FastAPI/Pydantic and AI tests/evaluation
```

Keep each app's package/configuration local initially. No monorepo build framework or shared package is necessary. Firebase configuration/rules may live at the root when explicitly approved. Use feature folders and create files only when they serve implemented functionality. Shared cross-runtime contracts belong in documented examples and contract tests before introducing generated client packages.

## 9. Citizen/Volunteer frontend architecture

Recommend `src/app` for routing/providers, `src/features` for auth, SOS, map and missions, and a small `src/shared` only for actual shared controls. Within user-web, share role-aware auth elements and primitives while keeping Citizen/Volunteer operational pages distinct.

Use route-level lazy loading for expensive map/admin-style bundles where useful. Start with local React state for forms and SDK listeners for realtime server data. Add a state/query library only when a concrete repeated need emerges; Riverpod and go_router do not transfer to React. Router and testing package choices remain unresolved.

Route guards improve UX; backend claims/profile checks, rules and Functions enforce authority. Handle unknown routes, refreshed deep links, auth restoration, expired sessions, denied permissions, disconnected/stale data and pending/rejected applications explicitly. Unsubscribe listeners and geolocation watches when their scope ends.

## 10. Mobile-first design requirements

Preserve approved CP1 information architecture and the established RescuFlow visual direction, not literal pixels. Citizen red and Volunteer blue require text/icons as well as colour. Source Sans 3 and existing DESIGN.md are migration references, not automatic web implementation.

Acceptance checks should include 320px narrow layouts, phone/tablet/desktop widths, enlarged text, accessible labels/errors, keyboard navigation, screen-reader status announcements, at least 44–48px primary touch controls, visible focus and sufficient contrast. Test browser keyboards, safe-area insets, dynamic viewport height, file selection and permission prompts on real phones. Emergency actions must remain easy to find; avoid map-only access to missions, decorative dashboards, excessive cards or motion.

## 11. Admin frontend architecture

Separate desktop-oriented routes for Live Ops, Case Review/Approval Queue, Volunteer Approvals, Mission Monitoring and Weather/Alerts. Tables and maps support review; raw citizen input must remain available beside AI interpretation and rationale.

Protect the actual data and mutation endpoints, not just the admin route. Provision admin access through a controlled server-side process; no public admin signup. Approval/rejection, reasons and operational corrections should be auditable. An audit trail supports these critical operations without implying a separate analytics subsystem.

## 12. Firebase responsibilities

| Service | Responsibility | Boundary |
| --- | --- | --- |
| Authentication | Identities, provider credentials, sessions/tokens | Does not itself implement all business role/approval checks |
| Firestore | Authoritative SOS, mission, role/application, alert and notification data | Rules restrict browser reads/writes; exact schema unresolved |
| Storage | Private volunteer documents and permitted SOS media | No public IC/certificate access; ownership/type/size rules required |
| Functions | Secure commands, transactions, AI orchestration, scoring and notification events | No trust in client-supplied scores/roles/lock ownership |
| Scheduler | Periodic external ingestion and necessary priority ageing | Idempotent work; cadence/cost reviewed |
| FCM | Supported browser push delivery | Supplementary to persisted in-app events |
| Hosting | Static builds for both web clients over HTTPS | Distinct deploy targets do not isolate backend authorisation |

Realtime listeners should be scoped to the user's permitted records and bounded queries. Listener reconnects, read cost, index needs and surge load must be measured. Do not claim offline rescue operation from SDK caching.

## 13. Cloud Functions responsibilities

Recommended commands include authorised SOS submission, volunteer approval/ID issuance, SOS approval/rejection, mission claim and controlled status transitions. Functions also orchestrate AI processing, deterministic priority updates, external data ingestion and notifications.

A submit command should validate identity and input, persist the original request with a trusted receipt time, and acknowledge receipt without waiting for Gemini or optional media. Use a client submission identifier to make retrying a lost response safe. Exact endpoint and storage contracts remain unresolved.

Callable Functions provide SDK integration and token handling, but each handler must enforce role, ownership, approved account status and allowed fields. Admin SDK access bypasses Firestore rules, so server checks are essential. [Callable Functions](https://firebase.google.com/docs/functions/callable), [Firestore security](https://firebase.google.com/docs/firestore/security/overview).

## 14. FastAPI responsibilities

Accept a minimal authorised analysis request, validate input, make one primary structured Gemini request, validate output with Pydantic and semantic checks, and return a bounded analysis result or explicit failure.

Keep the service free of mission writes, login, volunteer approval, notifications and general Firestore CRUD. Recommend no Firestore credentials/access for this service. Do not make it a second source of application truth. Limit payload size, timeouts and concurrency; handle empty/unsupported/unsafe model responses. Use request correlation without recording sensitive SOS text in ordinary logs.

## 15. Firebase ↔ FastAPI communication boundary

**RECOMMENDED REFINEMENT:** a Firestore creation trigger, after durable SOS receipt, claims processing and sends an authenticated HTTPS request to a private FastAPI deployment. Functions receives the response and conditionally writes analysis and priority. Browser clients never call the AI endpoint directly.

Cloud Run is a sensible deployment candidate within the existing Google ecosystem, not a locked hosting decision. Use a dedicated Functions service identity with invoker permission and a Google-signed ID token for the target audience; FastAPI does not need public access or browser CORS. IAM protection and input checks are distinct controls. [Service-to-service authentication](https://docs.cloud.google.com/run/docs/authenticating/service-to-service).

Do not acknowledge a browser request and then rely on untracked in-process background work. A durable Firestore event separates receipt from analysis. Exact claim/lease duration, retry policy and result envelope remain unresolved. Add a queue only if measured load or retry needs justify it; do not add Redis or a bespoke broker now.

## 16. AI scope and boundaries

Gemini understands English, Bahasa Malaysia, mixed language, Manglish, errors, panic-style/incomplete text, and extracts rescue-critical facts, vulnerability/contextual-risk indicators and a concise summary where useful. This is a target to evaluate, not a guaranteed language capability.

Unknown is distinct from absent. A message lacking an elderly person does not prove none are present. AI must not invent victim counts, coordinates, identity, safe roads, official flood alerts or mission decisions. Treat the description as untrusted data, including instructions embedded in the message. Do not grant model tools for dispatch or database mutation. Send only necessary SOS content; exclude NRIC, credentials, volunteer documents and unrelated personal data.

## 17. Final intended AI-processing pipeline

This is the approved target architecture pipeline; exact fields and implementation remain undecided:

```text
Citizen → authenticated submission validation → original SOS persisted
                                              ├→ receipt + admin queue
                                              └→ durable processing trigger
                                                  → authenticated FastAPI
                                                  → input validation
                                                  → one structured Gemini analysis
                                                  → Pydantic + semantic checks
                                                  → analysis returned to Functions
                                                  → provenance/conflict handling
                                                  → deterministic priority calculation
                                                  → conditional persistence
                                                  → admin review → approved mission
```

Raw text and citizen-entered structured values remain available. AI enrichment is separate and does not overwrite submitted facts. Flag conflicts for review. The authoritative policy for resolving conflicts between form values, analysis and admin corrections must be designed before scoring is connected.

## 18. Gemini API usage strategy

One request can include extraction, vulnerability/contextual-risk detection and a short summary. Use structured output with a supported schema/model, but do not pick a permanent model/version without a small quality/latency/cost comparison.

Normally one primary call per unique SOS input version is the goal, not an exactly-once guarantee. Timeouts can occur after the provider accepted a request. Duplicate triggers, deliberate reanalysis and bounded retries can increase calls; track them explicitly. Do not use another LLM call for scoring or routine waiting-time updates. No automatic chain of extraction/risk/summary agents is justified.

Gemini structured output constrains syntax/schema but does not establish semantic correctness. [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output).

## 19. Pydantic validation

Validate request/response structure, bounded text, enumerations, numeric ranges and cross-field consistency. Prefer explicit unknown/null values and reject unexpected privileged fields. Use strict types where coercion would hide malformed model output; decide normalisation deliberately. Validation failures must produce an explicit processing failure, not a made-up valid result. [Pydantic strict mode](https://docs.pydantic.dev/latest/concepts/strict_mode/).

Schema validity cannot establish whether extracted victims or risks are true. Require source evidence where practical, retain the original text and distinguish citizen-reported, model-derived and admin-confirmed facts. Evidence and confidence representations are unresolved; model confidence is not calibrated probability.

## 20. Deterministic priority engine

**LOCKED:** Gemini does not generate the final rescue score/category. The final engine is deterministic, explainable and tested.

**RECOMMENDED:** one versioned pure calculation module in Functions, supplied with authorised structured inputs and trusted time. Waiting-time changes do not require Gemini. Record enough rationale/input provenance to reproduce decisions and let admins understand them.

Candidate factors remain victim count, vulnerability, flood severity, contextual risks, elapsed wait and CP1's location consideration. No weights, thresholds, categories, distance radius, recomputation interval or final formula are defined here. Location's meaning must be clarified; distance alone should not silently become a disadvantage to remote victims. Structured flood data and citizen-reported conditions are not interchangeable.

Determinism supports academic defensibility, but does not itself establish fair or safe priorities. Unknown-data/failure behaviour, admin overrides and monotonicity properties require an approved policy and evaluation.

## 21. Human-in-the-loop workflow

Admin can review the original request immediately and compare validated AI analysis and deterministic rationale when available. AI failure must not disable approve/reject actions. Approval is a human operational decision; approval must not be inferred from an AI category.

Admin edits and rejection reasons require authorised writes and traceability. Approved requests become visible to eligible volunteers. Volunteers self-accept through secure locking; no autonomous dispatch is introduced.

## 22. AI failure/fallback behaviour

Durable receipt precedes AI. Keep processing state separate from rescue operational state. Conceptual labels such as pending/processing/succeeded/failed describe analysis only; they are not a final database enum.

On timeout, provider failure, refusal, malformed output or semantic validation failure: retain the SOS, expose an analysis-unavailable indicator and allow admin review from submitted facts. Never show a fabricated summary or silently assign the lowest urgency.

Whether to compute provisional priority from available submitted data or mark priority unassessed is unresolved. Until that policy is approved, manual review remains possible and no invented fallback score is specified. Do not bury unassessed cases at the bottom of a score-only queue.

Firestore event delivery is at least once and ordering is not guaranteed. Recommend a transactional processing claim keyed by request/input version, a bounded lease for abandoned work, and conditional completion. A delayed result must not overwrite newer edits or admin-confirmed values. Permanent failure must end bounded automatic retries; authorised manual retry must also be bounded. [Firestore triggers](https://firebase.google.com/docs/functions/firestore-events).

If enrichment persistence fails after a successful analysis, track incomplete processing and recover without deleting the original. Exact recovery and idempotency design is required before integration.

## 23. Citizen workflow

Role selection → Firebase phone OTP registration/login → required profile completion → location request when relevant → weather/flood view → structured SOS with description/count and permitted media → receipt → admin pending/decision → accepted mission/status timeline → resolution.

The owner-approved CP2 authentication amendment replaces §3.6's Citizen password setup/login with Firebase phone OTP. Preserve required profile information; there is no Citizen password setup or password-recovery flow. Do not persist OTP/NRIC in browser storage for convenience. If location is denied/unavailable, explain the problem and recovery. A user-confirmed map pin/address fallback is worth considering, but requires explicit approval because automatic GPS is a CP1 MUST; never silently present a fallback as verified GPS.

Optional photo upload must not become a reason to lose an otherwise valid emergency request. Lost connectivity before durable receipt must clearly show that submission is not confirmed; reconnect/retry must avoid duplicates.

## 24. Volunteer workflow

Role selection → Firebase phone OTP registration/authentication → required profile information, email and IC/certifications → restricted `pending` application → admin approval/rejection → approval generates unique Volunteer ID and approval email → future phone OTP login → UID-linked approved profile access → validated missions → atomic accept → navigation → on-the-way/arrived/completed updates → admin resolution where required.

Firebase authenticates the applicant before application submission. Pending applicants may complete their own application and access only explicitly permitted application information; they cannot access operational Volunteer features. Every operational request must enforce the authenticated UID’s link to an approved Volunteer profile. Volunteer ID is a business identifier only and must not be used as a credential or evidence of approval. Approval, unique ID issuance and email must be retry-safe; email failure must not undo approval or generate another ID. Email delivery, phone-number change/account recovery, approval revocation and rejection/resubmission policies remain unresolved.

## 25. Admin workflow

Controlled admin authentication → review incoming raw/enriched SOS → approve/reject with reason → review private volunteer applications → approve/reject and issue ID → monitor locked missions, freshness and statuses → resolve cases → inspect verified flood/weather feeds and failures.

Two browser apps can use the same Firebase project. A separate domain or UI bundle is not an access-control boundary. Browser and Functions checks must deny cross-role operations independently.

## 26. Mission locking

Use an authorised server-side Firestore transaction to check eligible/approved volunteer status, current case availability and lock ownership, then atomically record the claim and consistent assignment. Exactly one distinct volunteer can successfully claim a given available mission; losing claimants receive a clear conflict and refreshed availability.

Transaction callbacks can run again, so do not send notifications/email or call Gemini inside them. Perform idempotent post-commit events separately. [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions).

Test duplicate clicks, response-loss retry, competing claims, approval revocation and ownership checks for status updates. Mission timeout/release, multiple simultaneous missions, canonical status names and cancellation/resolution transitions remain unresolved. Frontend buttons and separate writes to a boolean lock are insufficient.

## 27. Maps and geospatial functionality

Use the Google Maps JavaScript API for browser mapping instead of Flutter's mobile SDK. Maps renders locations; browser geolocation supplies device observations. Required flood/shelter/case overlays still depend on available data and permitted access. Handle map load failure with useful list/status access. [Maps JavaScript API](https://developers.google.com/maps/documentation/javascript/overview).

Recommend an external Maps URL for directions/navigation after acceptance instead of implementing turn-by-turn navigation. Opening another app can suspend RescuFlow tracking; communicate that limitation and retest on return. It does not establish flood-safe roads or continuous volunteer tracking. [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started).

Firestore geohash proximity queries are a possible approach; they require distance filtering of false-positive results. No radius, storage schema or polling/write rate is fixed. [Firebase geoqueries](https://firebase.google.com/docs/firestore/solutions/geoqueries).

## 28. Geolocation and tracking limitations

Browser geolocation requires secure context and permission. Availability and accuracy depend on device/environment; an observation is not guaranteed precise GPS. Store/display observation time and accuracy as appropriate. Support timeout, denial, unavailable readings and revoked permissions. [Geolocation API](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API).

Only foreground location updates are promised. Visibility/lifecycle changes can interrupt execution and fresh positions; browsers can freeze/discard pages. On resume, refresh authorised data, renew relevant location watching and show stale/disconnected state until new observations arrive. Service workers do not supply a continuous background GPS solution. [W3C Geolocation](https://www.w3.org/TR/geolocation/), [Chrome page lifecycle](https://developer.chrome.com/docs/web-platform/page-lifecycle-api).

Distinguish server-confirmed mission status from last reported location. Do not animate stale positions as live or calculate confident ETA from stale coordinates. Exact update frequency, stale threshold, visibility permissions and retention remain undecided. Browser device simulation is insufficient evidence for these behaviours.

## 29. Notification strategy

Core: persisted in-app notification/events and realtime updates while the app is active. Supplementary: FCM web push where capability and permission permit. Request notification permission in context through a user action; handle denial without blocking core workflows.

Web push requires supported browser APIs, a service worker and token/VAPID setup. Apple documents iOS/iPadOS push for Home Screen web apps starting at 16.4; a normal Safari tab on the CP1 iOS 13 baseline cannot be promised equivalent push. [FCM web setup](https://firebase.google.com/docs/cloud-messaging/web/get-started), [Apple web push](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers).

A push worker or Home Screen opt-in does not imply offline/PWA functionality is core. However, if Home Screen installation is excluded entirely, supported iOS push scope must reflect that exclusion. Delivery is not guaranteed proof that a volunteer saw an alert. Persist the event independently, deduplicate sends and avoid sensitive SOS text/location in lock-screen payloads. Support matrix, token lifecycle, throttling and alert criteria remain unresolved.

## 30. External flood/weather integrations

CP1 candidates: OpenWeatherMap, Google FloodHub, JPS Public InfoBanjir, JPS Selangor, MetMalaysia and data.gov.my. CP1 claims APIs/scraping routes whose current accessibility has not been validated in this review. Treat v2's categorical “no public API” statement as historical, not present fact.

Investigate actual endpoints, licensing/terms, credentials, quotas, geography, timestamps, allowed scraping, field mapping and update cadence before selecting adapters. Prefer a small verified integration first. Keep secret-bearing calls and scheduled ingestion in Functions; publish normalised, sourced data in Firestore. CP1's 15-minute fetch cadence is the baseline target, not a guarantee of source freshness.

Show source, observation/fetch time and stale/unavailable indicators. Failed ingestion must not convert an old reading into a new live alert. NFR6 requires verified external data before flood notifications. Do not fabricate data or conflate Gemini-inferred SOS severity with an official flood warning.

## 31. Security boundaries

- **Identity/roles:** Firebase UID is authoritative identity; phone and human Volunteer ID are identifiers. Only trusted server/admin processes grant roles/approval. Recheck eligibility for privileged commands; route choice and client state are untrusted.
- **Authentication locked:** Citizen and Volunteer use Firebase Phone Authentication with phone number + OTP for registration and subsequent login. No separate Citizen password or Volunteer-ID/password credential flow is permitted. Email is profile/contact information, not an alternative login credential. Use Firebase UID as the identity key; enforce the approved Volunteer profile link server-side and in rules. Phone ownership verification alone does not establish Volunteer eligibility. OTP verification, expiry and resend behaviour must follow Firebase rather than the Flutter four-digit preview. Web reCAPTCHA/authorised-domain setup and SMS abuse/cost controls require implementation design. [Firebase phone auth](https://firebase.google.com/docs/auth/web/phone-auth).
- **Firestore/Storage:** default deny, enforce ownership, field immutability and roles; restrict raw SOS/precise locations/IC/certificates to authorised audiences. Design limited case projections because Firestore document reads do not selectively hide fields. Avoid public or long-lived shareable document links.
- **Server:** Admin SDK bypasses rules. Functions validate every command. FastAPI admits only authorised service callers and rejects oversized/unexpected input. CORS is not authentication. App Check may supplement abuse controls; it does not replace identity/roles.
- **Secrets:** Gemini/external secret keys stay server-side in managed secret configuration; no service-account JSON in source/client. `VITE_*` variables are shipped in browser builds and cannot hold secrets.
- **Public configuration:** Firebase web configuration is not a server secret; protect resources with rules and appropriate abuse controls. Browser Maps keys require API/referrer restrictions and quotas. [Firebase API keys](https://firebase.google.com/docs/projects/api-keys).
- **Privacy/abuse:** minimise AI payloads/logs, redact identifiers, cap input/retries/concurrency, and restrict reanalysis. Uploaded file validation must be enforced beyond an HTML extension filter; MIME/size/ownership rules and safe presentation matter. Retention/deletion and citizen map visibility need an approved policy.

## 32. Testing strategy

These are **planned checks**, not passing implementation results:

| Area | Meaningful verification |
| --- | --- |
| React | Role-before-auth, phone OTP success/invalid/expired/resend states, pending/denied access, deep-link refresh, focus/accessibility and narrow/large-text layouts; recommend Vitest + React Testing Library |
| Firebase rules | Emulator tests: own/other user access, pending/rejected volunteer denial, forbidden role/score/lock edits, admin-only review, private Storage access |
| Functions | Invalid tokens/claims, UID/profile linkage, pending/rejected/revoked Volunteer denial, forged Volunteer ID denial, submission idempotency, unique ID/email consistency and permitted transitions |
| Locking | Concurrent distinct volunteers: one winner; repeated same-user retry safe; stale client and revoked account denied |
| FastAPI/Pydantic | Missing/oversized input, strict types, unknowns, ranges, conflicts, invalid model responses and service auth rejection |
| AI orchestration | Duplicate/out-of-order events, timeout, refusal, stale response, failed result write, exhausted retry and admin review without AI |
| Priority | Reproducibility, boundary/unknown inputs, approved monotonicity, trusted waiting time and versioned rationale |
| End-to-end | Citizen submits → admin approves → eligible volunteer claims → status changes → citizen sees progress; include rejected SOS/application and AI failure |
| Real browsers | Android Chrome and iOS Safari candidates plus desktop Chrome/Edge; permissions, screen lock, app switching, navigation handoff, resume, uploads and push opt-in |

Recommend pytest for Python, Firebase Emulator Suite/rules tests for backend, and a small Playwright workflow suite for web. Exact package versions and browser matrix remain undecided. Mock Gemini for deterministic CI; keep a separately controlled live evaluation. Measure receipt latency independently from analysis latency, plus first-user SOS time and listener/write cost.

## 33. AI evaluation strategy

50–100 simulated SOS messages is a realistic descriptive capstone evaluation, not evidence of emergency-grade reliability or broad statistical generalisation. Start with about 50; expand if time permits. Cover overlapping categories of English, Malay, mixed/Manglish, spelling errors, panic, short/incomplete messages, contradictions, unknown counts and explicit absence/presence of vulnerable groups.

Create human-labelled expected facts and evidence before tuning; reserve an untouched evaluation subset and prevent near-duplicate leakage. Record model/prompt/schema versions and label ambiguities. Where possible have a second person review labels and disagreements. Use no real citizen identifiers.

Measure victim-count exact matches on known counts, unknown handling, per-indicator precision/recall with raw counts, schema-valid rate, unsupported-fact/hallucination rate, malformed-input behaviour, contextual-risk errors, latency and calls per request. Flood-severity labels need an agreed rubric and distinguish reported from inferred severity. Summaries can receive a small factuality/usefulness rubric.

Report errors and subgroup denominators; categories can overlap. A small held-out set has limited statistical power. Evaluate the deterministic engine separately; extraction accuracy does not validate the priority weights. Do not expand into training custom models or a full AI research programme.

## 34. Deployment considerations

Recommend separate Firebase Hosting targets for the static user/admin builds, sharing one application's Firebase resources. Production requires HTTPS, SPA rewrite/deep-link handling, correct authorised auth domains and restricted map keys. Multisite hosting supports this separation. [Firebase multisites](https://firebase.google.com/docs/hosting/multisites).

Recommend Node.js Functions plus a private Cloud Run FastAPI container. Exact regions, runtimes, service identity, timeouts, instances and deployment configuration remain unresolved. Choose compatible regions to reduce boundary latency; evaluate cold starts before paying for minimum instances.

Verify billing eligibility for Functions, Storage, scheduled jobs, phone/SMS, Maps and the chosen Gemini plan before configuring deployments. Budget alerts are not a hard spend cap; set appropriate quotas/instance limits and monitor usage. Do not promise a free or three-second AI system from this design. [Firebase billing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [Scheduled Functions](https://firebase.google.com/docs/functions/schedule-functions).

Use controlled development/test data and emulator-first tests; decide environment/project separation before live testing. Version prompts/contracts with code, redact logs and monitor submission failures, processing age, provider latency, duplicate calls and notification errors. No deployment is authorised by this handover.

## 35. Flutter preservation and migration strategy

Preserve `/mobile` exactly, including existing uncommitted changes; no removal, reformatting, dependency changes or backend connection during this review. Do not call unfinished work a clean completed baseline or automatically commit it.

Treat Flutter as a historical prototype/reference under the approved migration. Reuse flows, wording, licensed font assets, approved tokens and test scenarios where useful; translate them into React rather than copy Dart architecture. Riverpod/go_router and filename-only document previews are not production backend designs.

Record migration status clearly later in project documentation and avoid running dual active clients. Flutter maintenance, removal or archival requires explicit authorisation. Existing Flutter web support is still Flutter, not the proposed React user-web.

## 36. Explicit out-of-scope items

No government dispatch/BOMBA/PDRM integration, autonomous AI dispatch, biometric/government identity verification, non-flood support or guaranteed continuous background GPS. No offline rescue workflow/PWA cache requirement, extra database, Redis, RAG/vector storage, LangChain, custom ML or unnecessary microservices.

Chat, ratings, saved addresses, role switching and other prototype extras remain scope decisions. Home Screen push support, if selected, is distinct from promising offline functionality. This documentation update does not create apps/services, alter Firebase or commit files; only this handover and AGENTS.md are updated.

## 37. Risks and trade-offs

Highest delivery risks are phone OTP delivery/abuse and pending-account permissions, external data access, browser push/foreground limitations, data/rules privacy design and unbounded AI retries. The former auth-provider mismatch is resolved by the approved OTP-only amendment. FastAPI adds deployment work; React migration discards direct Dart code reuse but consolidates active frontend tooling.

The architecture should be judged by a small end-to-end working rescue flow, not by number of technologies. Keep the Python boundary narrow, one priority engine and one primary database. Investigate browser/OTP/data feasibility early; do not build a complete dashboard before resolving the blockers. Availability targets and emergency usability require measurement, not platform marketing claims.

## 38. IMPLEMENTATION DETAILS STILL TO BE DECIDED

| Decision | Needed before |
| --- | --- |
| Supervisor/owner acceptance of platform, conditional push and revised compatibility | Treating amended CP1 requirements as accepted |
| Phone OTP UX, reCAPTCHA/authorised domains, resend/expiry handling, SMS abuse controls, phone-number changes and account recovery | Production authentication; OTP provider and identifier strategy are already locked |
| Pending application permissions, approval/revocation enforcement details, admin authentication/provisioning and approval email delivery | Volunteer onboarding integration; pre-approval Firebase identity and approved UID/profile linkage are locked |
| Supported browser/OS versions and optional Home Screen push | Compatibility/notification acceptance tests |
| Location denial fallback, accuracy/freshness/update policy and navigation handoff acceptance | Location/tracking implementation |
| Privacy audiences, field projections, document/coordinate retention | Firestore/Storage schema and rules |
| Final schema, indexes, operational statuses and ownership/transition rules | Backend writes and mission lifecycle |
| Priority factors/weights/formula/categories, location meaning, unknown/failure policy and admin correction precedence | Priority engine |
| FastAPI request/response contract, schema/prompt/model versions and evidence format | AI integration |
| Processing leases, idempotency keys, bounded retry/recovery and stale-result policy | Durable AI orchestration |
| External endpoints, access/terms and source verification/alert thresholds | Flood ingestion/notifications |
| Deployment regions/IAM/billing/quotas/environment separation | Live configuration/deployment |
| Frontend router/state/testing packages and TypeScript use in Functions | Initial React/backend scaffolding |
| Mission release/timeouts, multi-mission policy and completion/resolution mapping | Mission acceptance/status implementation |

Citizen/Volunteer phone OTP and UID-linked Volunteer approval are resolved, not open questions. The remaining items above are deliberately unresolved. Scaffolding does not require final scoring weights; permission policies and OTP operational details must be designed before production account flows.

## 39. Recommended next development steps

1. Review the updated documentation. Architecture and Citizen/Volunteer authentication are owner-approved; record CP1 platform/authentication/push/compatibility amendments for supervisor discussion.
2. Design the locked phone OTP flow’s operational details, pending/approved permissions and admin authentication. Define minimum browser support and a small foreground-location/notification acceptance matrix.
3. AGENTS.md is updated as authorised. After separate implementation approval, inspect Node/package tooling and initialise user-web only with routing, role selection and the approved visual tokens. Preserve mobile.
4. Conduct bounded auth/geolocation/map/external-source feasibility checks early; document unsupported behaviour before substantial UI work.
5. Design the minimum Firestore/Storage permissions and mission transitions, then build one emulator-tested Citizen → Admin → Volunteer slice with atomic locking.
6. Add the private AI service, durable processing and deterministic engine after contracts/fallback policy are approved. Evaluate with simulated SOS text; integrate verified flood data and supported notifications incrementally.

Do not implement every subsystem at once. An initial user-web increment can use clearly labelled mock data; it must not imply verified login, live alerts or actual submissions.

## Phase 3 — AGENTS.md update record

| Action | Current section(s) | Proposed change |
| --- | --- | --- |
| Keep | 1–3, 6–8 | Purpose, objectives, MUST/WANT distinction, flood-only scope and assistive AI; annotate push/compatibility amendments rather than delete requirements |
| Keep | 11–12, 15–17, 21, 25 | Human review, server locking, security, incremental work, understandable code, small commits and explanations |
| Replace | 4 | Citizen/Volunteer platforms become mobile-first user-web; Admin remains separate desktop-first admin-web; preserve responsibilities and applicant restrictions |
| Replace | 5, 9 | React/Vite/TypeScript clients; Firebase application services; private Python/FastAPI/Pydantic analysis service; no direct browser Gemini calls |
| Replace/clarify | 10 | CP1 collections remain a planning reference, not final schema; require raw/derived separation, privacy projections, processing provenance and versioned contracts |
| Replace/clarify | 13 | Deterministic, explainable priority; recommend sole Functions implementation, no model-generated scores; weights and location interpretation remain unresolved |
| Replace/clarify | 14 | Locked Firebase phone OTP for both roles; pending Volunteer restrictions, operational-only ID and approved UID/profile access enforcement |
| Replace | 18–19 | Feature-oriented React app direction; independent user/admin projects; no empty layers or premature shared packages; historical Flutter status |
| Replace | 20 | React/rules/Functions/Python/AI/fallback/E2E/browser testing; include concurrent locking and lifecycle/permission failures |
| Replace/clarify | 22 | CP1 requirements remain authoritative; explicitly approved CP2 technology amendments govern stack; approved v3 handover is current technical baseline, v2 historical; recommendations are not locked automatically |
| Replace | 23 | CP2 prototype work has started; committed Flutter foundation plus unfinished auth preview edits; no React/FastAPI/Firebase implementation found locally |
| Replace | 24 | Revised Sprint 0: approved migration/OTP direction → resolve remaining browser/permission details → initialise user-web when authorised → role routing/design foundation → documented checks; no Flutter continuation |
| Retire/mark historical | Flutter-specific parts of 4, 5, 18, 20, 21, 24 | Riverpod/go_router, Dart/Flutter commands and Android Studio launch workflow apply only to preserved mobile prototype |
| Add | New browser constraints section | Foreground tracking, stale-location UI, resume/reconnect, explicit permission denial, conditional push and tested compatibility; no background/offline promises |
| Add | New AI boundary/fallback section | Persist original SOS first, private authenticated analysis, one primary call target, Pydantic/semantic checks, bounded retries/idempotency, no inferred dispatch/approval |
| Add | Security extension | Server-only secrets, public Firebase config distinction, VITE exposure, private documents/precise location, IAM and Admin SDK checks, AI endpoint abuse controls |
| Add | Migration/scope section | Preserve mobile including uncommitted edits; prohibit active Flutter features unless explicitly reopened; no additional infrastructure without a real requirement |

The proposal was approved on 12 October 2026 and applied as concise repository guidance referencing this handover, including the additional locked authentication decision. The table records the previous section mapping; the rewritten AGENTS.md uses a shorter structure. Documentation approval does not authorise app scaffolding, service deployment or deletion/archival of Flutter.

## Review evidence and limitations

Repository inspection included AGENTS.md, v2 handover, DESIGN.md, Flutter dependencies/router/auth sources/tests, Git status/history and searches for new apps/backend configuration. Direct PDF text inspection covered §3.3 pp.56–58, §3.4 pp.58–61 and §3.6 pp.71–80, including Figure 94's surrounding workflow. Page numbers refer to the PDF's 1-based pages. Figma screenshots supplied earlier establish visual/flow context; no new pixel-level design review was performed.

Official technical references linked beside claims were consulted on 9 October 2026. Browser capability documentation establishes constraints, not a tested device-support guarantee. No external flood API availability, deployed Firebase resources, billing account, network endpoint or runtime integration was verified. No application tests were required for this documentation-only change; future test strategies are explicitly planned.

Review outcome: the owner approved the architecture and locked phone OTP authentication for both roles on 12 October 2026. The handover and AGENTS.md have been updated; narrow AI ownership, durable submission/failure handling, secure transactions and explicit CP1 amendments remain the baseline. Stop for separate implementation approval.
# Owner-approved amendment — 25 October 2026

Citizen and Volunteer authentication changes from Firebase phone OTP to Firebase
Google sign-in, explicitly approved by the owner in the implementation conversation
to avoid SMS delivery costs. This amendment supersedes conflicting phone-OTP and
email-as-contact-only login decisions in the original v3 text above. Supervisor
approval is not established. CP1 authentication amendments must reflect this change.

Firebase UID remains authoritative. Google account identity is not verified legal
identity or approval to rescue. Contact phone numbers remain unverified without
independent verification. Volunteer application/documents, trusted Admin approval,
UID-linked eligibility and operational-only Volunteer ID remain required. Admin
provisioning/authentication remains unresolved. No new Firestore schema is approved.

The first Google increment connects live Firebase sign-in and sign-out and observes
Firebase session restoration. Profile persistence, applications, approval and private
workflows remain unavailable until trusted storage/access controls are implemented.
The local Phone Auth emulator is retained only as a historical development test.
