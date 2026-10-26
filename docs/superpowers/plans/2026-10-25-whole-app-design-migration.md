# RescuFlow Whole-App Design Migration Plan

> Execution guidance: use the executing-plans skill for one page at a time. The owner's page review gates override batch execution. This document authorises no automatic implementation, commits or deployment.

**Date:** 25 October 2026  
**Status:** C01 Home approved and saved in `4c4d858`. C02 Citizen Map and its approved shared navigation amendment are implemented for review; later pages remain unstarted.
**Goal:** Evolve all approved React pages into a calm, aligned, rounded and spacious RescuFlow interface while preparing honest, replaceable data integration boundaries.

**Architecture:** Retain the separate mobile-first user-web and desktop-first admin-web applications. Present page-specific view models through replaceable services; preserve Firebase Google identity and keep synthetic development scenarios isolated from real authenticated users. Secure commands belong to Cloud Functions, with Functions orchestrating the dedicated FastAPI/Gemini analysis service.

**Tech stack:** React, Vite, TypeScript, React Router, Firebase Auth, planned Firestore/Storage and Node Cloud Functions, FastAPI/Pydantic/Gemini, Google Maps JavaScript API and browser geolocation.

**Authority:** Read [AGENTS.md](../../../AGENTS.md), the owner-approved amendments in [v3](../../RescuFlow_CP2_Architecture_Handover_v3.md), and the applicable product requirements before each increment. This roadmap records the current conversation's design direction. Generated images are composition references, never functional specifications.

## 1. Approval and preservation rules

- The owner approved Home, then reviewed/revised a Map image preview and explicitly authorised C02. C02 now awaits rendered-page review; later pages remain gated by its approval and focused commit.
- Work sequentially: one page, review, corrections, approval, focused commit, then the next page. Do not redesign all pages in one pass.
- The owner's page-by-page commit instruction applies after page approval; stage only that page and necessary reviewed dependencies. Never sweep existing edits into a commit.
- Preserve all pre-existing uncommitted changes, including current authentication work. Inspect `git status` and the relevant diff before editing or staging.
- Keep `/mobile` untouched. No dependency overhaul, repository cleanup, deployment or backend provisioning is part of visual approval.
- Preserve existing routes and behaviour unless a flow change is separately explained and approved. Do not turn a visual proposal into new scope.
- Preserve the owner's existing page content during visual changes. Do not remove observations, forecasts, nearby information or existing navigation simply to simplify the composition. Remove decorative slogans and development-preview banners from the reviewed product surface; retain concise source/sample/freshness identification and truthful errors at the relevant action.
- Update this roadmap after each approved design change. Update the canonical `DESIGN.md` only after the owner accepts the actual direction; do not overwrite its historical decisions during this planning increment.
- Approval of a colour, screenshot or page does not approve schemas, security policies, production credentials, external sources or a backend deployment.

## 2. Visual direction to carry into page reviews

The agreed direction is muted blue, neutral light surfaces and charcoal structure, combining the generated RescuFlow boards with the owner's grouped settings, map-sheet and rounded form references. The implementation targets below remain adjustable through page review.

| Element | Target |
| --- | --- |
| Main brand/action colour | Muted blue `#365F7D`; replace the former blue/slate only through the reviewed migration |
| Background / surface | Soft neutral `#F5F6F7` / white `#FFFFFF` |
| Main text / Admin rail | Charcoal `#20282D` |
| Semantic colours | Amber for caution, red for SOS/urgent/destructive actions, green for confirmed success; always include words/icons |
| Typography | Existing system font stack for mobile; preserve current Admin font unless a later page review approves a change |
| Mobile spacing | Start with 20px gutters, 24–32px between sections; adapt map edges and narrow widths rather than forcing uniform padding |
| Corners | Approximately 16–20px on grouped surfaces; controls sized to purpose, not every element a pill |
| Touch and text | At least 44px interactive targets, comfortable body/input text, wrapping labels, visible focus and enlarged-text support |
| Effects | Solid colours, fine borders and restrained shadows. No gradients, neon, fake status bars or decorative emergency effects |
| Composition | A distinct task-specific layout for Home, maps, intake, tracking, settings, queues and review workspaces |

Validate actual foreground/background contrast, focus indicators, disabled states and error colours. Hex choices alone are not accessibility verification. Dark mode is not approved by these references.

Owner-approved navigation amendment during C02: Citizen navigation is **Home | Map | SOS | Track | Alerts**; SOS opens rescue intake, while Emergency Contacts remains in the drawer. One shared component defines geometry across Citizen pages. Black outline icons and a red-outline-only SOS; no filled SOS box. Preserve Volunteer destinations **Home | Missions | Map | Activity | More**. Admin keeps labelled desktop navigation and a light working area.

## 3. Inspected baseline and integration truth

Source inspection on this date, not a runtime certification:

- `user-web/src/app/UserApp.tsx` defines current Citizen and Volunteer routes; `admin-web/src/app/AdminApp.tsx` defines Admin routes.
- `user-web/src/app/GoogleProvider.tsx` observes Firebase identity, restores sign-in state and supports sign-out. Its `run` command reports that saving is not connected and returns false.
- `user-web/src/app/context.ts` still exposes a local scenario service from `dev-mocks/service.ts`; Admin uses the historical `Provider`. These are migration dependencies, not production database/security implementations.
- Firestore profiles, Volunteer application persistence and trusted approval are not implemented in the current authentication increment. Do not attach synthetic profiles or sample approval to real Firebase UIDs.
- Current files include page-scoped styles plus legacy `experience.css` and `ios.css`. Shared style changes can affect other routes and require explicit regression inspection.
- Google map components exist. A basemap does not establish verified flood overlays, source freshness or continuous tracking.
- Build/lint/test scripts exist in both packages. No application tests were run for this documentation-only increment.

## 4. Repeatable page workflow

For every row in the page inventory:

- [ ] Inspect its component, styles, route/access gate, current data source and relevant requirements.
- [ ] Explain the page composition, primary action, retained behaviour and any necessary shared changes before editing.
- [ ] Record its integration contract: reads, commands, identity requirements, freshness, privacy and unavailable states.
- [ ] Implement only the authorised page and its smallest necessary dependencies. Keep new styles scoped; do not activate whole-app token replacements prematurely.
- [ ] Verify the meaningful interactions and required states, including narrow screen, enlarged text and keyboard/focus behaviour.
- [ ] Show the owner the actual rendered page with its real/mock/unconnected status stated clearly.
- [ ] Wait for owner feedback. Correct this page until approved; do not start the next page while review is pending.
- [ ] Record approval and update this plan and, when applicable, the canonical design specification.
- [ ] Review the staged diff, commit only approved work and record the commit reference. Resolve overlapping pre-existing changes before staging.

Each review reports: changed files, visible changes, preserved functionality, verification evidence, integration status and remaining limitations. Use statuses **Not started → In progress → Awaiting review → Approved → Committed**. Approval must come from the owner, not elapsed time.

## 5. Data integration placeholders: required design work

“Placeholder” means a defined replaceable boundary and honest UI state, not invented operational success. Do not create empty service folders or a speculative database schema. Add a boundary when the first authorised page actually needs it, then reuse it.

### A. Frontend and UI responsibilities

- Components consume typed page data and command results, not imports of scenario records, Firestore collection paths or provider-specific responses.
- Define shared result states where needed: loading, ready, empty, unavailable, permission denied, failed and stale. Preserve last-known content during reconnect only with an explicit freshness label.
- Expose mutation states: idle, submitting, server-confirmed success and failed. Never show a receipt or advance a mission because a timer elapsed or a client flag changed.
- Use real stable IDs, explicit missing values and source timestamps. Keep event time, last position time and provider fetch time distinct. Missing coordinates, counts and summaries must not become zero/default facts.
- Draft form state is not a durable submission. On sign-out/account changes, clear private state and subscriptions; do not leak one user's data to another.
- Fixtures are visibly development-only and injectable for review/testing. Production unavailable states must not silently fall back to fictional records.

### B. Service boundaries to define incrementally

Names below describe responsibilities, not final endpoints, collections or exported identifiers. Inspect existing code before choosing the smallest module and signatures.

| Boundary | Page-facing reads / commands | Unconnected behaviour | Later trusted implementation |
| --- | --- | --- | --- |
| Identity and profile | Observe identity; read/update the UID-linked profile | Identity may be real while profile is absent/unavailable; phone labelled unverified | Firebase Auth plus authorised profile persistence |
| Awareness | Read observations, alerts and source health with issued/fetched timestamps | No verified data / source unavailable; optional labelled development fixture | Verified source adapters, scheduled fetching, authorised publication |
| SOS | Submit a validated draft; read/subscribe to owned request and timeline | Keep draft and report no durable save; no fabricated receipt | Functions validates/persists original SOS before acknowledging; Firestore reads/listeners restricted by ownership |
| AI and priority | Read separate analysis, processing state and deterministic assessment | Analysis pending/failed/unavailable; original stays readable | Functions orchestrates authenticated FastAPI/Gemini; validated versioned enrichment; one authoritative deterministic priority engine |
| Volunteer eligibility | Read own application/eligibility; submit profile/documents | Explicit not connected; no synthetic approval or mission access | Private Storage uploads and trusted application/approval commands linked to UID |
| Missions | Read eligible mission summaries; accept; observe assignment; update progress | No claim of reservation/assignment/success | Authorised Functions transaction, eligibility and single-active-mission enforcement, permitted transitions |
| Position | Report permitted foreground position; read authorised last report | Denied/unavailable/inaccurate/stale labels | Authorised writes/reads with time and accuracy; no guaranteed background tracking |
| Admin | Read authorised queues/details; approve/reject and audit commands | Development preview clearly separate from secure access | Separately approved Admin provisioning/authentication and server-side role checks |

Proposed locations: evolve existing `user-web/src/lib/` for provider adapters only when needed; put feature-specific types/mappers beside their feature; keep page layout in current `pages/` files. Inspect existing cross-app imports before extracting genuinely reused code. No new monorepo/shared package is approved.

### C. Persistent-data and command rules

- Original SOS submission, AI analysis and priority assessment remain separate records linked by request ID and input version. Do not overwrite Citizen facts with inferred information.
- Final Firestore schemas, status enums, priority policy and FastAPI contracts require their own approved integration increment. UI models must not accidentally declare those decisions final.
- Submission retry needs a planned idempotency identifier; request acknowledgement follows durable storage independently of AI latency. AI failure must retain the request and support human review.
- Availability is presentation; mission locking is server-side. Test competing acceptance and rejected transitions when real commands are authorised.
- Browser code does not call Gemini/FastAPI directly or hold service credentials. FastAPI performs narrow AI processing, not duplicate application CRUD.
- Public maps expose approved public observations, not raw private SOS locations/documents. Define role-limited case views before real reads are connected.
- Supplementary push, upload limits, retention and Admin authentication remain separate decisions; do not invent operational guarantees.

## 6. Division and page sequence

All rows start **Not started** unless updated in the review ledger, with **no page approval and no commit**. Composite states below stay within the existing owning page until a separate route is justified. Resolve any necessary dependency before the page; do not bypass access restrictions to obtain a prettier preview.

### Division 0 — foundation within the first page

First authorised increment: Citizen Home plus scoped tokens it actually uses. Inspect `CitizenHome.tsx/.css`, `UserShell.tsx`, `MobilePage.tsx/.css`, existing style cascade and relevant map/awareness dependencies. Introduce shared primitives only when there is concrete reuse. Before expanding their reach, show their effect on already approved pages.

Completion: Home is owner-approved; its fixtures/unavailable source states are honest; other routes retain their existing appearance and behaviour. No global restyle disguised as foundation work.

### Division 1 — Citizen core

Paths below are under `user-web/src/`.

| ID | Page / route | Existing owner | Design and integration deliverable |
| --- | --- | --- | --- |
| C01 | Home `/` | `pages/citizen/CitizenHome.tsx` | Local awareness, restrained map context, rescue action and owned active-request entry; distinguish public data from private records |
| C02 | Map `/map` | `components/maps/MapView.tsx` and basemap components | Map/sheet hierarchy, layers/legend, permission and source freshness states; no invented hazard coverage |
| C03 | Call `/contacts` | `pages/common/Contacts.tsx` | Clear contact choices and dial handoff; verify displayed contact information before publishing |
| C04 | SOS `/sos` | `pages/citizen/SosForm.tsx` | Accessible structured intake, location confirmation, draft validation and review state; no save claim until trusted acknowledgement |
| C05 | Receipt `/requests/:id/received` | `pages/citizen/Received.tsx` | Durable acknowledgement presentation, independent AI processing state and recovery for missing/unauthorised request |
| C06 | Track `/track` | `pages/citizen/Track.tsx` | Progress-first layout, no-request state, permitted Volunteer details and position freshness |
| C07 | Request detail `/requests/:id` | `pages/citizen/RequestDetail.tsx` | Owned original facts and confirmed timeline, active/completed/cancellation variants as permitted |
| C08 | Alerts `/alerts` | `pages/citizen/Alerts.tsx` | Scannable verified-source notices, stale/empty/error states |
| C09 | Alert detail `/alerts/:id` | `pages/citizen/AlertDetail.tsx` | Source, issued/updated time, affected area and factual guidance |

Finish and approve every row separately. SOS review is initially a state of C04, not an automatically added route. Unconnected production actions remain unavailable with an explanation; development fixtures can demonstrate the intended layout without pretending persistence.

### Division 2 — access and account

| ID | Page / route | Existing owner | Design and integration deliverable |
| --- | --- | --- | --- |
| A01 | Role intent / access entry | `pages/auth/Auth.tsx`, current shell | Preserve public Home landing; review where role choice belongs before adding a standalone route |
| A02 | Google access `/login`, `/volunteer/login` | `pages/auth/Auth.tsx/.css`, `lib/googleAuth.ts` | Preserve real Google sign-in, restoration, cancelled/failed sign-in and intended destination; no password/OTP redesign |
| A03 | Account `/account`, `/volunteer/account` | `pages/auth/Account.tsx` | Honest signed-in identity/profile-not-connected state; real auth is not an application profile |
| A04 | Profile `/profile`, `/volunteer/profile` | `pages/common/Profile.tsx` | Clear editable data provenance; persistence unavailable until integrated; contact phone unverified |
| A05 | Drawer / shell | `app/layouts/UserShell.tsx` | Secondary navigation, accessible open/close/focus, role-specific destinations; review both roles' effects |
| A06 | Settings `/settings`, `/volunteer/settings` | `pages/common/Settings.tsx` | Rounded grouped rows, settings only where functional; distinguish browser permissions from app preferences |

Shared variants are reviewed together when a common component changes; this is an explicitly declared dependency, not permission to redesign unrelated pages. Do not undo existing authentication edits.

### Division 3 — Volunteer

Paths below are under `user-web/src/pages/volunteer/` unless noted.

| ID | Page / route under `/volunteer` | Existing owner | Design and integration deliverable |
| --- | --- | --- | --- |
| V01 | Application `/apply` | `VolunteerApplication.tsx` | Profile/document intake, private upload states, validation; file selection is not upload success |
| V02 | Status `/application-status` | `ApplicationStatus.tsx` | Pending/rejected/revoked/missing states with appropriate restrictions; eligibility from trusted record |
| V03 | Home `/home` | `VolunteerHome.tsx` | Approved operational identity and active mission emphasis; never sample approval for real users |
| V04 | Missions `/missions` | `Missions.tsx`, shared `MissionRow.tsx` | Eligible, limited mission summaries, clear availability/freshness and loading/empty states |
| V05 | Mission detail `/missions/:id` | `MissionDetail.tsx` | Review before acceptance; pending acceptance and lost-race/denied responses |
| V06 | Active mission state of detail | `MissionDetail.tsx` | Confirmed assignment, permitted progress, foreground location and external navigation handoff |
| V07 | Completion state of detail | `MissionDetail.tsx` | Confirm outcome and show server confirmation; unresolved outcomes/policies are not invented |
| V08 | Map `/map` | `components/maps/MapView.tsx` | Volunteer-limited map and foreground permission lifecycle; review shared Citizen map regressions |
| V09 | Activity `/activity` | `Missions.tsx` activity variant | Existing history presentation; lower-priority feature, do not invent new retention/query behaviour |
| V10 | More `/more` | `VolunteerMore.tsx` | Calm grouped secondary navigation and real sign-out |

V05–V07 are separately reviewed increments of one existing component. Do not implement later states early without approval. UI acceptance cannot substitute for transactional locking.

### Division 4 — Administrator

Paths below are under `admin-web/src/pages/` unless stated. Admin child routes follow `admin-web/src/app/AdminApp.tsx`; confirm deployed URL prefixes before changes.

| ID | Page / child route | Existing owner | Design and integration deliverable |
| --- | --- | --- | --- |
| D01 | Entry `login` | `AdminEntry.tsx` | Honest development entry; secure authentication remains a separately approved decision |
| D02 | Overview `overview` | `Overview.tsx` | Attention summary connected to actionable queues, no decorative uptime/analytics |
| D03 | Request queue `sos` | `Requests.tsx` | Search/filter/table, review status distinct from priority and AI processing |
| D04 | SOS review `sos/:id` | `SosReview.tsx` | Original, AI and deterministic assessment separate; human review and trusted approve/reject results |
| D05 | Operations `operations` | `LiveOperations.tsx` | Coordinated map/list/detail with explicit observation and position freshness |
| D06 | Mission queue `missions` | `Requests.tsx` missions variant | Available/assigned/progress summaries without exposing excess private data |
| D07 | Mission detail `missions/:id` | `SosReview.tsx` mission variant | Confirmed assignment and audit timeline; not a separate dispatch system |
| D08 | Volunteers `volunteers` | `Volunteers.tsx` | Application queue and eligibility states |
| D09 | Applicant `volunteers/:id` | `VolunteerReview.tsx` | Restricted document review, trusted decision, operational ID after approval |
| D10 | Sources `sources` | `Sources.tsx` | Actual source freshness/failures, not fictional health percentages |
| D11 | Source detail `sources/:id` | `SourceDetail.tsx` | Last fetch/success/error, provenance and unavailable integration state |
| D12 | Alerts `alerts` | `AdminAlerts.tsx` | Source-backed notices and precise supported actions |
| D13 | Alert detail `alerts/:id` | shared Citizen `AlertDetail.tsx` + Admin wrapper | Desktop context while preserving shared Citizen detail |
| D14 | Activity `activity` | `AdminActivity.tsx` | Actor/action/event timestamp from actual audit data when connected |
| D15 | Settings `settings` | `AdminSettings.tsx` | Functional preferences/account information, no assumed Admin provider |

Review `app/layouts/AdminShell.tsx` changes with their first consuming page and check existing cross-app imports. Do not generate a new page file where an existing variant is sufficient.

### Division 5 — supporting pages and conditional extras

| ID | Page | Existing owner | Gate |
| --- | --- | --- | --- |
| S01 | Preparedness `/preparedness` | `user-web/src/pages/common/Preparedness.tsx` | Lower priority; concise flood guidance with appropriate sourcing |
| S02 | About `/about` | `user-web/src/pages/common/About.tsx` | Accurate scope, human review, privacy and limitations |
| S03 | Existing chat routes in all roles | shared `pages/common/Chat.tsx`, Admin wrapper | Scope confirmation required before redesigning chat; generated boards do not approve it. Completed chat read-only if retained |
| S04 | Not found and restricted states | app routes, `Protected.tsx`, restricted layout | Consistent recovery paths, no eligibility bypass |

Development-only phone authentication test pages are historical tooling, not redesign targets. Do not delete or expose them as a production login path in this increment.

## 7. Milestones: frontend, backend and validation

| Milestone | A. What actually works in UI | B. Real data / what remains unconnected | C. Completion gate |
| --- | --- | --- | --- |
| M0: this roadmap | No UI change | No integration changes | Roadmap exists; owner reviews next increment |
| M1: C01 Home | Approved responsive Home and scoped foundation | Existing real identity preserved; awareness/requests use explicit unavailable states or isolated development fixtures | Owner approval, relevant checks, no unrelated route changes, focused commit |
| M2: C02–C09, individually | Citizen map/intake/tracking/alert interactions as approved; local drafts only where stated | Real persistence not assumed; verified awareness and SOS adapters connected only under separate authorised increments | Every page reviewed and data-state checklist complete; no false receipt |
| M3: A01–A06, individually | Existing Google access preserved and account layouts improved | Profiles remain absent/unconnected until authorised persistence work | Auth restoration/sign-out and identity-switch regressions checked; no synthetic user profile |
| M4: V01–V10, individually | Application and operational layouts, gated unavailable states; development scenarios for review only | Real upload/approval/locking require trusted backend integration | Owner page approvals; no client-only security or claim of durable assignment |
| M5: D01–D15, individually | Reviewed Admin workspaces and clearly identified development preview | Auth/provisioning, private reads and secure commands separately authorised | Each page approved; no unsupported operational data/security claims |
| M6: S01–S04 and consistency pass | Approved supporting pages and consistent cross-role presentation | Optional chat remains gated; unavailable providers stay honest | Owner approval of any shared refinement, targeted regression evidence |
| I1: identity/profile/application integration | UI transitions from explicit unavailable to real saved states | Authorised rules, private Storage and UID-linked profiles/applications; trusted approval/Admin access resolved before approval commands | Emulator ownership/eligibility/upload tests plus real integration evidence |
| I2: durable rescue workflow | Citizen → Admin → Volunteer → Citizen uses real records | Original submission, separate analysis/priority, approval, atomic acceptance and transitions connected | Durable reload, two-volunteer claim race, denied access, AI failure and realtime status verified |
| I3: awareness/location integration | Verified observations and foreground position freshness replace fixtures | Source access/terms/quotas checked; scheduled refresh target and failure handling implemented | Measured freshness/error states and real-phone permission/resume validation |

Integration milestones are not postponed automatically until M6: identify and propose the smallest relevant integration increment as soon as its first page contract is reviewed. For example, plan SOS persistence before claiming C05 works; plan eligibility before claiming V03 works. Ask for approval of consequential contracts, then implement an authorised integration increment between page reviews. Do not derail an approved visual page with an unapproved backend build.

## 8. Verification plan

- Documentation-only work: review links, page inventory, approval boundaries and staged/untracked diff. No claim of application tests passing.
- Page increments: use the package's actual scripts: `npm.cmd run build`, `npm.cmd run lint`; run relevant `npm.cmd test -- <test-file>` from `user-web`. Admin's test script delegates to user-web; do not describe it as an independent Admin test suite.
- Select existing tests affected by behaviour and add meaningful tests for changed interactions/access/data states. Do not create screenshot-mirroring tests for every spacing adjustment.
- Inspect mobile at narrow and normal phone widths, desktop Admin at practical widths, enlarged text, long labels, keyboard navigation, focus, contrast and touch targets. Real-phone browser testing remains required for location/lifecycle claims.
- Verify loading, missing/empty, unavailable integration, denied permission, failed retry, stale source, reconnect and confirmed success states appropriate to each page.
- Auth regression: restoration pending, signed out, Google cancellation/failure, account change, sign-out, and no inherited synthetic approval/profile.
- Integration tests when authorised: rules/ownership/private documents, pending/rejected/revoked eligibility denial, duplicate submission idempotency, competing mission claims, permitted transitions, AI failure/malformed/stale analysis and deterministic policy tests only after policy approval.
- A successful build or screenshot is not proof of backend security, real persistence or a completed rescue workflow.

## 9. Review ledger and document maintenance

Unlisted inventory IDs remain **Not started**. Add a row when work is authorised; never mark a whole division approved from one page screenshot.

| Page ID | Status | Owner approval evidence | Data mode / remaining integration | Verification | Commit |
| --- | --- | --- | --- | --- | --- |
| C01 | Committed | Owner approved Home and asked to continue its style | Existing Firebase identity retained; Home public development fixtures isolated through its source, no real owned request or private profile mocked | See C01 record and latest C02 regression results | `4c4d858` |
| C02 | Awaiting review | Map preview revised and implementation explicitly authorised; rendered approval pending | Real basemap, replaceable CitizenMapSource; source examples in development only, production unavailable state. No backend writes or secure case publication implemented | 38 tests passed across 10 files; user/admin builds and user lint passed; browser flow checked | None; waits for owner review |

### C02 implementation record

- `components/maps/CitizenMap.tsx/.css` owns the Citizen-only interaction; `MapView.tsx` delegates full Citizen maps while retaining existing Admin/Volunteer/compact implementations.
- `citizenMapData.ts` defines typed public view records and a replaceable load interface. Development public awareness and approved seed cases are dynamically sourced from existing fixtures; no private identity/profile/phone is added to the map. Production returns unavailable without silently showing samples. Realtime service integration is still outstanding.
- Left panel supports independent Flood warnings, Water level, Rainfall, Shelters/PPS and the retained Forecast layer. Clear removes overlays. Cases keeps existing priority labels as provisional UI categories; no scoring weights/policy were invented. Case examples use approximate public locations and no private detail link.
- No sheet is shown until View list or a marker is selected. Grouped enabled-layer lists link to details, with Back to list restoring scroll. Layer/mode changes dismiss incompatible selections. Entry/exit motion respects reduced motion. No prominent Delayed badge; original observation and source-failure metadata remain.
- Marker styling is optional in the existing GoogleBasemap and enabled only for Citizen Map. Google attribution is reserved below the sheet. Location is requested only through the explicit control; denial/error and accuracy/time are surfaced. Continuous/background location is not claimed.
- `components/navigation/BottomNavigation.tsx/.css` is the single shared navigation. Citizen changes to Home/Map/SOS/Track/Alerts; Volunteer destinations stay unchanged. Home composition is preserved except the explicitly authorised common navigation geometry. No synthetic unread Citizen badge is inferred from development scenario data.
- Regressions: 38 tests across 10 files passed using threads, including layer selection, list/detail/back, hidden selection removal, empty layers, production fixture isolation, public-safe sample shape and Google SOS access intent. User-web build/lint and Admin build passed. Browser checks covered map default/filter/list/station states; permission prompts were not accepted on the user's behalf.
- Some initial test-worker starts timed out before any test ran; rerunning with the existing threads pool succeeded without changing test configuration. This is not evidence of a feature failure.
- No commit/deployment for C02 before rendered review. Preserve `/mobile` and the existing Home commit.
- Final browser checks: real Google station marker activated with Enter, list/detail flow and Case public summary rendered, 320px layout had no horizontal document overflow. Home and Map both reported a 70px navigation bar with identical Home/Map/SOS/Track/Alerts destinations. This remains desktop browser emulation, not real-device certification.

### C01 implementation record

**Latest alert action colour:** Owner requested a narrower, medium muted-red View alert button. It uses `#B95159`, 4px/8px padding, 8px corners and the existing 44px minimum touch height. This supersedes the blue alert-button treatment below; Home approval/commit remain pending.

**Alert action refinement:** “View alert” uses a filled muted-blue button treatment with 8px corners and compact 6px/12px padding, retaining a 44px minimum touch height. It remains a navigation link to the same alert detail route. Awaiting Home approval; no commit.

**Typography/shadow revision (latest, awaiting review):** Following the owner's Flowly reference, Home keeps a clean system sans-serif stack (the exact reference font is unidentified) and increases key text: section headings 19–21px, grouped row titles 16px, main supporting prose 15px, metadata 12–14px and shortcuts 15px. Most wording uses near-black `#1C1C1E` or dark supporting `#3F454A`; blue remains for icons/actions and amber for warning context. White groups, shortcut tiles, warning and map containers receive one restrained downward shadow. Content, service boundaries and page order are unchanged. Scope remains C01 pending owner approval.

**White-group spacing/navigation refinement (latest, awaiting review):** White river, warning-list and request containers follow the owner's grouped-list reference with 20px outer corners, 18px inner padding and inset separators. Category tiles retain their smaller corners. The light top navigation gains a subtle downward shadow. These refinements retain the pale rainfall background and rainfall → river → warning order. The standalone sample banner stays removed; source-level fixture provenance remains. The signed-out request test explicitly flushes its resolved adapter before checking the rendered privacy state to avoid a timing-sensitive wait.

**Soft weather/grouped information revision (latest, awaiting review):** Weather now uses a pale blue-grey background with dark text instead of the high-contrast dark blue block. River level moves immediately after rainfall and before the warning, in a white 8px-radius box. Nearby warnings and owned-request information regain white grouped containers with 8px corners and inset rows. The standalone “Sample data” label is removed; original source-level sample provenance remains discreetly in metadata, because fixture readings must not imply a live integration. Category shortcuts, nearby warning entries, measurements, forecast periods and service interfaces are unchanged. This supersedes older open-list and dark-weather notes below.

**Header/category revision (latest, awaiting review):** Home has a light header distinct from the blue weather background, no RescuFlow wordmark, a descending-length three-line menu glyph, and spaced menu/location controls. Circular shortcuts are replaced with compact rounded rectangular category links: Rescue and Shelters in the first row, Preparedness below; under 360px all three stack. Icons use small rounded-square backgrounds. The duplicate bottom shelter list was explicitly removed at the owner's request; the shortcut and service data remain. Other nearby warnings and original observations/forecast are retained. This supersedes the circle-shortcut notes below.

**Latest owner-requested composition revision (awaiting review):** The rainfall/forecast area is a full-width blue background continuous with the Home header, with no card perimeter or rounded corners. Remaining alert/map corners are reduced to 8px. Request rescue, shelters and preparedness are grouped as three circular icon shortcuts using the owner's category/circle references. River information uses a divider-separated observation row; nearby warnings, shelters and request content use open lists instead of repeated boxes. Existing content, destinations and the replaceable service boundary are retained; the previous large rescue/preparedness cards are replaced by those shortcuts, not removed functionality.

**Owner-requested revision (awaiting visual approval):** Rainfall and original short forecast now lead the page, followed by the warning, compact river/shelter summary tiles, rescue action, map, nearby warnings/shelters, owned-request area and preparedness guide. The slogan and Home preview banner were removed. Restored original public fixture content is mapped through `getHomePreview` in `dev-mocks/awareness.ts`, dynamically loaded only in development by the replaceable Home service. Production defaults remain unavailable; no synthetic identity, approval or owned request is supplied. A compact sample/source label remains because the public observations are not verified live data. The four original forecast periods remain 10:00–13:00; the reference's 24-hour values/graph and evacuation orders are not copied. The following original delivery notes are historical where this revision differs.

Revision verification: user-web build and lint passed; 12 targeted Home/authentication tests passed across 2 files using forks. The content-preservation test checks rainfall/forecast → alert → map → nearby order, original 4.20 m and 32 mm values, original forecast periods and preparedness link, absence of slogans, and explicit sample provenance. Existing request privacy/race and Google access checks remain passing. Inspected 320px and 390px layouts; no horizontal document overflow observed. No commit; C01 still awaits the owner's visual approval.

- Visual evidence reopened before editing: generated Citizen core board, the owner's rounded grouped Settings reference and map/bottom-sheet reference. Home follows the compact location header, two-line introduction, information panel, map preview, rescue action and grouped supporting rows.
- Files: `user-web/src/pages/citizen/CitizenHome.tsx`, its CSS, new `homeData.ts` and `CitizenHome.test.tsx`; a Home-only header/location/preview-notice branch in `app/layouts/UserShell.tsx`. Pre-existing authentication changes in that shell were preserved and must not be swept into the future page commit.
- Palette and geometry remain scoped to `.rf-home-screen`; other pages were not redesigned. `DESIGN.md` remains unchanged pending owner acceptance of the rendered page.
- Data boundary: `HomeDataSource.load({ area, uid, signal })` returns separate awareness and owned-request views. Provider names, observation/fetch times, stale information, loading/failure/retry and missing data have explicit presentation states. The default adapter supplies no invented weather or requests. It is an interface placeholder, not a working Firestore integration.
- Request ownership must later be enforced by backend/rules. This increment only prevents stale account/area responses from appearing in Home and hides any request without an authenticated UID; those UI checks are not production authorisation.
- Targeted verification: `npm.cmd test -- src/pages/citizen/CitizenHome.test.tsx src/app/GoogleAccess.test.tsx --pool=forks` — 2 files, 11 tests passed. The initial threads worker timed out before tests; forks was used without changing project test configuration.
- Visual review: 320px and 390px phone widths and 1280px desktop, real basemap rendering, area selection and Call dialog. No horizontal document overflow observed at checked widths. Real-phone testing and enlarged-text certification remain outstanding.
- User-web `npm.cmd run build` and `npm.cmd run lint` passed. No deployment or commit is included in this increment.

After each owner-approved revision, record the page ID, date, accepted composition/token change, affected shared components, contract decisions and verification. Keep rejected proposals historical rather than presenting them as active requirements. Update `DESIGN.md` only with accepted design decisions and explain precedence over its older palette; do not rewrite architecture/authentication requirements in a visual guide.

## 10. Next action

The current increment is **C02 Citizen Map plus its approved shared navigation**. Wait for the owner's rendered review, correct Map if requested, then make its focused commit before starting the next page. Show a design image for the next page before code changes, per the owner's updated workflow.

### Change log

- 25 October 2026: Created the owner-requested page-by-page roadmap and explicit data integration placeholder strategy. Only this new Markdown file was created; existing design specifications and application code were not changed.
- 25 October 2026: Owner authorised starting implementation. C01 delivered for visual review with scoped styles, real basemap and explicit replaceable data interface. Later pages, canonical design approval and the page commit remain pending.


### C02 owner revision: persistent category sheet (25 October 2026)

This supersedes earlier C02 notes about an initially absent sheet, grouped lists and a View list action. Keep the white sheet visible in collapsed and expanded states. Its category buttons select independent lists for flood warnings, water level, rainfall, shelters/PPS and forecast; Cases mode shows approved public cases. Category selection expands the sheet. Use grey list tiles with 10px corners inside the white sheet. Animate expansion and respect reduced motion. Collapse retains the handle and categories.

Layer checkboxes control map overlays only; clearing them does not remove category records or selected details. Remove both View list in the layer panel and the separate list tool. Keep source/freshness metadata and the replaceable public-data interface. Lower Flood/Cases to 28px from the map top. No live-data/backend integration is added by this visual revision. C02 remains awaiting owner review; no next page or commit yet.


### C02 review correction: footer and Cases cards (25 October 2026)

Remove the exposed map-credit strip below the information sheet: anchor the sheet at the navigation boundary and size the basemap above it so Google attribution remains visible. Override shared Citizen bottom padding only on Map to avoid document overflow. Cases list now expands on mode selection into horizontally swipeable, scroll-snapping cards: urgency, operational status, approximate area/title, people and situation summary, plus View for existing in-map detail. Public citizen names remain excluded. Flood categories retain their vertical grey rows. Cards use existing public-safe service records; no backend or real-data integration is implied. Await owner review before commit or the next page.


### Access increment — owner-approved implementation, 25 October 2026

- C02 Map was committed by the owner as dc4809e. This increment touches access and onboarding only; SOS intake redesign is not included yet.
- Approved visual reference: six-panel access concept; heading Choose your role, one-time slide-up with reduced-motion alternative, no app logo, #408CCF primary buttons, 16px input/button corners, 22px role cards and 24px guest dialog.
- Guest protected routes show a sign-in/signup dialog; dismissal returns Home. Sign-in/signup intent and a restricted local return path survive role selection and authentication.
- Real Firebase SDK actions: Google popup, email/password signup and login, verification mail/resend/refresh, password-reset mail, auth restoration and sign-out. Email/password requires project provider configuration. Duplicate provider accounts are not automatically merged; secure explicit linking is deferred to account management.
- Citizen and Volunteer profile forms collect full name, contact phone (unverified) and private IC number; Volunteer includes contact email, optional organisation, identity document and required certification. No synthetic defaults or local/session-storage persistence. Selected files remain File objects in component memory; no filename-only upload claim.
- Replaceable OnboardingService receives UID, role and typed form values. Current adapter deliberately rejects saves: Firestore schema/rules, trusted ownership validation, Storage uploads, review/approval and persistence are pending. Successful saving and successful rescue submission must not be simulated.
- Verification: component tests cover guest prompt dismissal, preserved intent, Firebase credential submission, mismatch rejection, reset flow, email verification, IC isolation and truthful save failure; existing Google and Volunteer-denial tests retained. Browser preview checks styling and navigation only; no real accounts/emails/documents submitted during visual QA.
- Await owner visual review before committing this access increment or redesigning the SOS intake page. Preserve /mobile and unrelated edits.


Access verification result: user-web build and lint passed; focused Google/access/redirect tests passed
(16 tests before the final three added access cases). Full-suite run then passed 50 of 51 tests;
the only failure was Home's old /login href expectation after the approved /access change. After
updating that expectation, affected Home and access suites passed all 17 tests. Browser checks at
390x844 confirmed role selection, both auth layouts, Volunteer navigation, centred SOS prompt and
Not now returning Home. No Firebase console changes, live account creation, verification/reset
email delivery, uploads, profile writes, deployment or commit were performed. /mobile is untouched.


### Owner-approved incremental SOS/Track build — 26 October 2026

Owner approved the revised image boards and explicitly requested small, separate commits.
Commit order: (1) isolated development preview entry and profile preview, (2) SOS details/location,
(3) SOS review/receipt service boundary, (4) tracking list and progress details. Blue progress bars,
muted red rescue actions, 16px controls, white grouped review boxes and shared navigation are locked.
Preview routes and fixtures must be development-only, with no synthetic Firebase session, UID,
profile saving, real submission, eligibility or mission locking. Production protected routes stay
restricted until real profile/request services are integrated. Preserve /mobile.


### SOS/Track implementation record — 26 October 2026

Implemented in separate local commits on codex/sos-tracking-ui:
- f3f7bdd: isolated development preview access and profile forms, without a synthetic Firebase session.
- 77e7f2e: empty SOS input model, validation, explicit GPS request and manual map/coordinate selection.
- d2fba17: structured intake, water level, people, reported assessment, vulnerabilities and actual selected File objects.
- 9119d3a: blue progress, white grouped review boxes, stable retry key, truthful receipt/error boundary, preview-only acknowledgement.
- 3bbe1b6: compact tracking rows, filters and replaceable private tracking source.
- 0ac0055: detail dialogs, assigned-progress page, timestamped reported positions, cancellation acknowledgement and development scenarios.

Current actual behaviour: /dev/preview/sos and /dev/preview/track are reachable only in development.
The sign-in/role screens and guest dialog provide a development shortcut. Preview acknowledgement
adds an in-memory tracking record; Reset or leaving the preview discards those records. No Firebase
identity, profile approval, mission lock, real rescue submission, upload or server write is simulated
as production functionality. Scenario names and positions are fictional. Private IC is not included
in the SOS payload or tracking record. Selected photo Blob URLs are revoked on removal/unmount.

Production boundaries: SosSubmissionService is a page command contract, not a Firestore schema;
the default adapter refuses submission. TrackingSource defaults to unavailable, never sample data,
and provides load/cancel and an optional subscription contract for later real services. UID changes
remount private tracking state; subscriptions and loads abort/unsubscribe on teardown. Cancellation
controls reflect the provisional pre-assignment rule, but trusted commands must enforce it and handle
races before integration. The client retry key alone does not establish server idempotency. Profile
completion, owned request loading, Functions persistence/idempotency, media Storage, AI enrichment,
deterministic priority, realtime delivery and Admin/Volunteer operations remain integration work.
Messaging/contact buttons show an unavailable state; no messages or phone calls are fabricated.

Browser validation with simulated values exercised manual coordinates, location reconfirmation,
intake/review, preview receipt -> matching history record, cancellation -> updated status, assigned
Volunteer detail, and a 320px viewport without horizontal overflow. Actual GPS permission was not
accepted on the owner's behalf. Desktop emulation does not certify real-phone permission behaviour.
Production output must exclude the preview entry, examples and bypass links. /mobile is unchanged.


Final verification: full user-web suite passed 65 tests across 19 files. The subsequent SOS UID
isolation regression and affected SOS/Track tests passed 4 tests across 2 files. Final build, lint
and git diff --check passed. Production JS was inspected for absence of preview entry text, bypass
links and PREVIEW-CASE fixtures. Browser screenshots are saved as sos-details-built.png,
sos-review-built.png, tracking-list-built.png, tracking-progress-built.png and
tracking-assigned-built.png under the task visualization directory. No actual Firebase request,
media upload, message, call, backend deployment or mission assignment was performed.
A final small hardening commit contains photo URL cleanup, draft/location reconfirmation,
account-scoped draft/record state, detail scroll/focus handling, preview shortcut and this record.

## SOS owner revision — 26 October 2026

Small completed commits:
- 3ec7e86: full-page rescue map picker replaces coordinate popup; explicit confirmation and cancellation.
- ee5faf3: local photo previews in review and original tracking submission, with unavailable holders.
- 2cc0501: pinned dialog Close and development Exit controls.

Contact refinement reads a UID-scoped ProfileContactSource projection, displays name/phone and
allows request-only edits. The default source returns unavailable until persistent profiles are
implemented. Development Profile -> SOS carries only in-memory name/phone, never IC or synthetic
Firebase identity. Acknowledged details cannot be overwritten by a late profile response.

Google rejected geocoding because project billing is disabled. Owner chose manual placement for
now. In-browser tapping and confirming an actual Google map point worked; automatic address
search remains blocked. No billing settings changed. GPS denial is covered in tests; actual
location permission was not accepted for the owner. Search adapter remains ready for integration.

Verification: 72 tests passed across 21 files; production build, lint and diff whitespace check
passed. Browser checked profile contact display, request contact editing and manual map confirmation.
Photos remain local files in development; no Storage upload or production rescue persistence is
claimed. Screenshot: location-picker-updated.png in the task visualization directory. /mobile untouched.

## C08/C09 Alerts revision — 26 October 2026

Owner replaced the earlier tabbed/searchable concept with one simple notifications list and
message detail page. List committed separately as 15d2c80. Yellow warning and blue bell symbols
identify flood/weather versus rescue updates. Read/unread is not colour-only. Opening a detail
calls markRead; failure does not hide its message or pretend persistence succeeded. Unknown IDs,
loading, unavailable and empty states are explicit. Shared bottom navigation is reused.

NotificationSource is a page-facing replaceable interface, not a Firestore schema. The production
adapter returns unavailable until the feed and owned read receipts are integrated. Future adapters
must enforce recipient ownership at the trusted boundary and preserve original verified source
metadata internally even though the simplified Citizen detail has no source section. No private
mock rescue record is attached to real Firebase accounts. Development /alerts has only an example
public warning. /dev/preview/alerts demonstrates both warning and rescue rows and in-memory read
state; Reset clears it. Reload is not persistent read-state storage. Admin legacy views are
preserved separately pending their own design increment. /mobile remains untouched.

Validation: full suite 76 tests/23 files passed; after adding identity-separated preview receipt
coverage, all 5 affected tests passed. Browser tested list -> detail -> back read effect, both icon
types, MYT timestamps and 320px layout without horizontal overflow. Screenshots alerts-list-built.png
and alert-detail-built.png are in the task visualization directory. No Firebase writes, map billing
changes, push delivery, deployment or chat work performed.

## Drawer then Home alarm — 26 October 2026

198f00e implements the approved grouped, full-height left navigation separately. Citizen and
Volunteer destinations are preserved; credentials/application status does not grant operational
access. Native modal containment, scroll locking, reduced-motion handling and sign-out failure
feedback are included. Follow-up fixes restore focus to the explicit menu button after dismissal;
choosing a destination leaves focus handling to the destination. Existing authentication guards
are unchanged. No saved address/contact-management features were invented.

The subsequent Home increment adds the approved local Emergency alarm shortcut in the existing
quick-action grid, without removing original Home content. /alarm is public. Tap to sound and Stop
control a replaceable local AlarmPlayer using Web Audio, with pending-start cancellation, playback-
failure/interruption handling, node/timer cleanup and stop-on-hide/exit. It sends no request, stores
no personal data and requires no backend adapter. Tests inject a player so checks emit no sound.
Actual phone loudness, silent-mode and output-device behaviour still require real-device testing;
no background, volume override or rescue-delivery claim is made.

Validation: full suite passed 89 tests across 26 files. Subsequent drawer-focus and tone-cleanup
checks passed with all 13 affected tests. Browser verified the left drawer, dismissal/focus return,
Home shortcut navigation and the alarm information control without sounding an alarm in the owner's
browser. Screenshots: side-navigation-built.png, home-alarm-shortcuts-built.png and
emergency-alarm-built.png in the task visualization folder. /mobile remains untouched. No deployment,
Firebase writes, billing changes or production security changes.
Final affected-page verification: 33 tests across 5 files passed; production build, lint and whitespace checks passed. Alarm layout also checked at 320px without horizontal overflow.

## Destination-only navigation repair — 26 October 2026

Owner authorised correcting confusing page-to-page destinations only. First commit 23b74a4
routes Home rainfall/river links to existing Map observation details, Shelters to its category,
and area links to their area. The owned-request shortcut now goes to the current Track page.
Map observation sheets no longer link non-notification records into Alerts. Map query parameters
select existing categories/records; no external data integration or Maps configuration changed.

The following increment carries validated known return destinations through detail, auth and
shared-page links, with safe direct-entry fallbacks. Profile authentication retains Profile as its
intent. Public shared Volunteer information routes keep Volunteer navigation; operations remain
behind the original guards. Restricted access exits to public Home or the existing application
form instead of another identically restricted screen. Mission/Chat/Admin review back links
retain their originating page; nested returns preserve their parent context. No route-state value
grants a role, profile approval or operational access. External/unknown return targets are rejected.

This increment does not redesign Profile/onboarding, persist queue filters/scroll state, replace
SOS/Track component state with browser history, remove historical routes, implement chat, complete
backend profiles, or change quotas/billing. /mobile remains preserved. Existing visual layouts
and CSS remain unchanged. Browser checked Home rainfall -> Map record, Shelters -> shelter list,
Home warning -> Back Home, Profile -> role choice -> login with Profile return intent, and Volunteer
Preparedness -> Contacts -> Back Preparedness with Volunteer navigation.

Verification: both user-web and admin-web production builds and lint passed. Final full test run
passed 92 tests/26 files; two workers timed out before loading their files. Rerunning those two
files with --maxWorkers=1 passed the remaining 9 tests, for 101 passing tests across verification
runs. No test-runner configuration was changed. Whitespace checks passed. Browser evidence is
navigation-alert-return-fixed.png in the task visualization directory.

## Volunteer Home review increment — 26 October 2026

Owner approved building the revised Volunteer screens incrementally, with actual Citizen
components and spacing taking precedence over differences in the generated preview boards.
This increment stops at Home and the compact active-mission side panel for visual review.

- `ad1876d`: extract the existing Citizen rainfall/forecast, river, warning, shortcut, map
  and nearby content into `FloodHome`. Citizen keeps its content and owned-request section.
- `d8830bd`: Volunteer Home uses that component and the same Home header, padding and blocks.
  Replace Request rescue with Active mission; keep Alarm, Shelters and Preparedness. Add the
  availability switch and In progress side tab. The panel shares Citizen's timeline renderer,
  has black structural controls, gray facts and no embedded map. Escape, close, backdrop,
  scroll locking, focus return and reduced motion are supported.
- `36c56f3`: reuse the existing awareness map, alerts and alarm views with Volunteer route
  context. Compact mission maps and existing operational access guards are unchanged.

Integration boundary: `VolunteerHomeSource` exposes UID-scoped loading and acknowledged
availability changes. The default implementation returns unavailable; it does not inherit
the old synthetic Volunteer profile, approval or assignment. Identity changes discard the
previous Home state. No Firestore schema, trusted eligibility, persistence, real-time mission
subscription or transactional acceptance is implemented by this UI increment. Home awareness
keeps the existing replaceable source and its existing sample/source-status disclosure.

Development-only entry: `/dev/preview/volunteer-home`, with `?mission=none` for the idle state.
Mission examples and availability changes are in-memory and resettable, isolated from real
UIDs and production routing. Continue mission and other operational links retain the current
access guards; the remaining mission screens are a later increment, not completed here.

Verification: 19 affected Home/Map/Tracking tests passed, then 42 tests passed across seven
files covering the updated Home command acknowledgement, auth restrictions, navigation,
alerts and alarm. Both frontend production builds and user-web lint passed. An earlier full
run stalled after a failure and was interrupted; it is not counted as a passing full suite.
The affected Map tests were rerun successfully after correction. Desktop browser checks at
390px and 320px covered idle/active Home, availability, the panel, Escape and focus return;
320px had no horizontal overflow. These are not real-phone certification or backend tests.
Evidence: volunteer-home-built.png, volunteer-home-actions-built.png and
volunteer-active-panel-built.png in the task visualization directory.

Next, after Home review: mission list/detail and progress screens, then Activity/Settings and
the application flow. Application submission must reuse the original access form's blue,
block radii and spacing. Pending/rejected applicants stay outside the operational workspace;
persisted application retrieval and approval require real backend work and must not be
presented as implemented by previews. `/mobile` remains untouched. No deployment or push.
