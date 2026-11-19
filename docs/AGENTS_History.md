# RescuFlow instruction history

Archived on 19 November 2026 during the owner-approved documentation cleanup.

This file preserves the full AGENTS.md immediately before consolidation.
It contains superseded requirements, dated implementation claims, and past
task-specific authorisations. Use the current [AGENTS.md](../AGENTS.md) for
active instructions and the [status checklist](RESCUE_FLOW_CHECKLIST.md) for
implementation and verification evidence. Historical authorisations apply to
their original scope. Historical status statements describe their original dates.

Relative links inside the preserved document originally resolved from the repository root.
The current consolidated guide also records later owner-approved decisions from
the project conversation, including removal of Volunteer ID confirmation,
one-time approval acknowledgement, mission navigation, and rain advisories.

---

## Preserved AGENTS.md before consolidation

# AGENTS.md — RescuFlow CP2 Development Guide

## Supabase registration implementation — 4 November 2026

The owner subsequently authorised completing setup, deployment and related commits.
This supersedes the documentation-only restriction in the earlier amendment.
Firebase Authentication remains identity. The active registration adapter now uses
Supabase `citizen_profiles`, `volunteer_applications`, private `registration-staging`
and `registration-submitted` buckets, and the `firebase-access`/`registration` Edge
Functions. SQL leases/transactions prevent duplicate application finalisation.
Tables use text Firebase UIDs and verified-project/email owner-read RLS; no client
application writes or submitted-document writes/deletes are granted.

Live access/registration security checks passed with disposable accounts, including
concurrent requests, spoofed-file rejection, uppercase UUID canonicalisation and
private access. Existing one Citizen profile, one Volunteer application and two
files (63,480 bytes) were copied and checked; Firebase originals remain intact.
The key-creation restriction was restored and temporary IAM removed after secure
credential transfer. Never print or commit cloud secrets. See `supabase/README.md`.

The legacy Firebase backend and `onboardingFirebase.ts` are rollback references,
not the active registration data path. Do not blindly restore/re-run migration
after new Supabase writes: rollback needs data reconciliation. Billing, old cloud
resource deletion and disabling shared services remain separately authorised work.
Actual browser OAuth/email delivery and real-phone acceptance remain unverified;
browser automation timed out despite the local HTTP route responding successfully.
Admin provisioning/approval/IDs, SOS, mission operations, Realtime UI subscriptions
and AI orchestration remain separate increments; this setup does not implement them.

## Owner-approved Supabase migration — 4 November 2026

The owner confirmed retaining Firebase Authentication and moving application data,
uploads, trusted application commands and realtime updates to Supabase. This
amendment supersedes conflicting Firebase-only backend requirements below and in
the v3 handover. It is owner approval, not evidence of supervisor approval.

Target: existing Firebase Google/email-password identity and UID; Supabase
PostgreSQL as the sole application database replacing Firestore; private Supabase
Storage replacing Firebase Storage; Supabase Edge Functions plus database
transactions replacing Firebase application Functions; Supabase Realtime for
authorised live updates. PostgreSQL replaces the database rather than adding a
second source of truth. React clients and the dedicated Python/FastAPI/Pydantic
AI boundary remain. Hosting, Maps, AI and scheduled-operation costs are separate.

This turn authorises documentation and owner-led console setup guidance only.
Migration code, deployment, resource deletion and Firebase billing changes are
not authorised by this amendment. The previously deployed Firebase registration
remains the current implementation until a verified migration is completed.
Preserve existing records/files and Firebase UIDs. Inspect live data before
choosing a migration method; do not assume it contains only test records.

Preserve server-side eligibility/ownership/transition checks, pending restrictions,
private documents, idempotent submission, atomic mission acceptance, deterministic
priority and human review. Use restrictive database Row Level Security (RLS),
private buckets and trusted commands; never expose service-role/secret keys.
Firebase UIDs are text identifiers, not Supabase Auth UUIDs: do not assume
`auth.uid()` or `auth.users` contains Firebase users. Verify Firebase project,
token signature/audience/issuer/expiry and email verification at trusted boundaries.
Plan trusted provisioning of Supabase's required `role: authenticated` Firebase
custom claim; it is an API access role, never Volunteer/Admin authorisation.
Do not preserve a Firebase Functions dependency solely to provision that claim
without explaining the conflict with the no-billing goal.

The owner wants hands-on Supabase setup. Guide in manageable batches and explain
each console setting. Remain on Free within quotas; do not promise unlimited free
usage or emergency-grade availability. Never unlink billing/downgrade Firebase
until replacement behaviour and data preservation are verified and separately
authorised. See `docs/Supabase_Migration_2026-11-04.md` for the agreed direction,
setup sequence and acceptance gates. Detailed schema and command contracts remain
to be designed incrementally before implementation.

## Registration persistence increment — 27 October 2026

The owner approved private UID-keyed `citizenProfiles` and `volunteerApplications`,
one current Volunteer application per UID, and PDF/JPEG/PNG documents up to 5 MiB.
The registration implementation now includes callable Functions, private Storage
uploads and saved-record retrieval; this supersedes descriptions below of the
rejecting onboarding adapter. The owner authorised live connection on 27 October;
the three Functions and Firestore/Storage rules are deployed to `rescuflow`.
Live SDK smoke tests passed for both registration paths and private access;
disposable accounts/data were removed. Browser OAuth/email delivery and real-phone
acceptance remain unverified. See `functions/README.md` for schema, commands,
upload cleanup and limitations. No approval/ID/email or rescue workflow is added.
Keep IC data out of browser disk persistence, public models and logs. No permanent
public download URLs. Pending applicants remain denied operational access.

## Latest owner-approved access amendment — 25 October 2026

In the design review the owner explicitly chose **Add email/password and Google**, then
approved implementation. This supersedes the earlier Google-only prohibition on password
login for Citizen/Volunteer; it does not change Admin provisioning. Use Firebase email/password
and Google providers, Firebase email verification and password reset. Never request a Google
password inside RescuFlow or automatically merge accounts on matching email. Account collision
errors must direct users to their existing method; explicit secure linking remains a separate
account-management increment.

The owner also approved collecting IC number for both Citizen and Volunteer, after authentication,
with full name and contact phone. Phone remains unverified contact information. IC data is private,
not identity verification, and must never enter public map models, synthetic profiles or browser
persistent storage. Role selection is navigation intent only. Volunteer document review, trusted
Admin approval and UID-based eligibility remain required.

This increment adds Firebase SDK authentication actions and styled access/onboarding pages.
Profile saving, document uploads and application approval still have no persistent backend adapter;
the onboarding service rejects saves explicitly and cannot grant operational access. Do not claim
that the presence of these forms means profile registration or rescue workflows are connected.
Firebase console provider enablement and real email delivery need environment verification.


## Owner-approved authentication amendment — 25 October 2026

The owner explicitly approved replacing Citizen/Volunteer phone OTP with Firebase
Google sign-in to avoid SMS delivery costs. This amendment supersedes all phone-OTP-only
requirements below and in the v3 handover. It is owner approval, not evidence of supervisor approval.
Firebase UID remains authoritative identity. Phone numbers are contact information and
must be labelled unverified unless independently verified. Google sign-in does not prove
legal identity or Volunteer eligibility. Volunteer documents, trusted Admin approval,
UID-linked eligibility and operational-only Volunteer ID remain required. Role selection
is navigation intent only. Admin authentication remains separately unresolved.
Do not introduce password login or WhatsApp OTP without a further approved decision.

The current integration increment connects real Google sign-in, auth-state restoration
and sign-out. Firestore profiles, application submission and approval are not implemented;
real authenticated users must not inherit synthetic profiles or sample approval. Mock
workflows are historical development references, not functioning backend operations.

## 1. Purpose and source of truth

RescuFlow is a Sunway University capstone: **An AI-Assisted Geospatial Platform for Real-Time Flood Monitoring with Integrated Victim Reporting and Rescue Coordination**.

CP1 completed research, requirements and design. CP2 implements and evaluates the system. Do not assume planned features exist.

- Current detailed technical source of truth: [CP2 Architecture Handover v3](docs/RescuFlow_CP2_Architecture_Handover_v3.md), owner-approved and updated on 12 October 2026.
- CP1 remains authoritative for objectives and functional requirements, except explicitly approved CP2 amendments documented in v3.
- Approved CP2 platform and authentication decisions supersede conflicting Flutter/password/Volunteer-ID-login assumptions. Record requirement changes; do not claim supervisor approval without evidence.
- The CP1 proposal and v2 handover remain historical requirement/design references. Suggestions are not approved decisions.
- If a requirement conflicts with implementation plans, explain it before changing scope. Read the relevant v3 sections rather than duplicating the entire handover here.

## 2. Approved architecture and repository boundaries

- `/user-web`: React + Vite + TypeScript; mobile-first Citizen and Volunteer application.
- `/admin-web`: separate React + Vite + TypeScript; desktop-first Administrator application.
- Firebase Authentication: identity and sessions; Firestore: primary database; Storage: required uploads.
- Node.js Cloud Functions: secure application commands, mission locking, AI orchestration, notifications, scheduled operations and application logic.
- Python + FastAPI + Pydantic: dedicated AI-processing service using Gemini.
- Firebase Hosting and Cloud Scheduler remain planned infrastructure.
- Google Maps JavaScript API and browser geolocation replace native map/location assumptions. Geohash proximity queries remain a design option.

Use simple feature-oriented folders and create shared code only when there is actual reuse. Do not introduce empty layers, monorepo tooling or shared packages without a clear benefit. Frontend routing/state packages are not locked. Riverpod/go_router apply only to historical Flutter work.

## 3. Roles and locked authentication

Role selection occurs before registration/login. Selecting a role is navigation intent, never authorisation.

**Citizen**

- Register and log in through Firebase Phone Authentication: phone number + OTP.
- No separate password login, password setup or password-recovery flow.
- Complete required profile information; access flood/weather maps, submit GPS-associated SOS requests and track rescue status.

**Volunteer**

- Register and subsequently log in through Firebase Phone Authentication: phone number + OTP.
- After Firebase authentication, submit required profile information, email and IC/certificates.
- Remain restricted in `pending` until Admin approval; authentication alone does not grant operational access.
- Approval generates a unique Volunteer ID. It is an operational/business identifier, **not a Firebase login credential**.
- Operational access requires the authenticated Firebase UID to link to an approved Volunteer profile. Enforce this in rules and server commands, not just route guards.
- Approved volunteers view validated missions, accept atomically, navigate and update permitted statuses.

**Administrator**

- Review SOS and Volunteer applications, approve/reject, monitor missions and verified flood/weather information.
- Admin authentication/provisioning remains unresolved. Do not infer that Citizen/Volunteer OTP decisions automatically determine Admin login.
- No public admin signup or client-assigned administrative roles.

Email is Volunteer contact/profile information, not a login alternative. Do not implement dummy email aliases, ID/password mappings or custom password databases. OTP length, verification, expiry and resend must follow Firebase's actual contract; the Flutter four-digit preview is not authoritative. Phone changes/recovery, SMS abuse controls and web reCAPTCHA/domain configuration remain to be designed.

## 4. Core workflow and AI boundary

Preserve structured SOS intake, geospatial monitoring, human validation, dynamic priority and duplicate-response prevention.

1. Validate and durably store the original SOS before AI processing; acknowledge receipt independently of Gemini latency.
2. Functions orchestrates an authenticated server-to-server FastAPI request. Browser clients do not call Gemini or the AI service directly.
3. Gemini assists multilingual/informal SOS understanding, structured extraction, vulnerability/contextual risk identification and concise summaries.
4. Prefer one primary Gemini analysis call per SOS input version. Bound retries and make orchestration idempotent; do not promise exactly-once provider calls.
5. Pydantic validates structure and constraints. Semantic checks, unknown values, provenance and admin review are still required; schema validity does not prove truth.
6. Final priority is deterministic and explainable. Keep one authoritative engine; v3 recommends Functions ownership. Do not let Gemini generate final scores or dispatch decisions.
7. Admin reviews original/enriched input and approves/rejects. Approved cases become available to eligible volunteers.
8. Volunteer acceptance atomically locks assignment; permitted progress updates lead to completion/resolution.

FastAPI must not duplicate Firebase CRUD, authentication, approvals, notifications or mission writes. Keep raw citizen facts separate from AI enrichment; do not overwrite facts with model guesses. If AI fails, retain the SOS and allow admin review. Do not fabricate summaries or default failed cases to low urgency. Processing labels are separate from operational statuses; final enums are unresolved.

## 5. Transactions, schema and security

- Enforce mission acceptance through a server-side Firestore transaction or equivalent atomic mechanism. Two distinct volunteers must not both claim the same available mission.
- Authorise identity, approved eligibility, availability, ownership and transitions server-side. Do not rely on disabled buttons or client lock flags.
- Keep external side effects outside retryable transaction callbacks; deduplicate subsequent notifications.
- CP1 collections are references, not a final schema. Explain significant schema changes before implementation.
- Do not invent final priority weights/formulas/categories, Firestore schemas, FastAPI contracts, mission release policies or deployment settings.
- Use least-privilege Firestore/Storage rules. Protect IC/certificates, raw SOS and precise locations. Design limited case views where needed; public maps must not expose private records by default.
- Admin SDK bypasses Firestore rules: Functions must perform their own authorisation and validation.
- Keep Gemini/external secrets and service-account credentials server-side. Never put secrets in `VITE_*` variables or commit credentials.
- Firebase web configuration is public configuration, not a privileged secret. Rules, appropriate abuse controls and restricted Maps keys protect resources.
- Secure the FastAPI service boundary with authenticated service identity; CORS is not authentication. Restrict payload size, retries and concurrency; minimise/redact sensitive logs and AI payloads.
- File-picker filters are not upload security. Enforce ownership and approved file constraints at the trusted boundary.

## 6. Browser, maps and notification constraints

- Design user-web for narrow phones, touch, enlarged text, accessible labels/errors, visible focus and keyboard/screen-reader use. Preserve CP1 flows and approved visual direction; avoid decorative emergency UI.
- Request location permission in context. Handle denial, timeout, unavailable/inaccurate location, stale readings and reconnect/resume explicitly.
- Foreground geolocation is the supported direction; do not guarantee continuous background tracking after screen lock, app switching or external navigation.
- Distinguish confirmed mission status from last reported position. Show freshness; never present stale positions as live.
- Realtime in-app updates are core. Web push is supplementary where browser capability and permission allow; document the CP1 notification amendment and tested device matrix.
- Service-worker push/Home Screen opt-in does not imply offline/PWA functionality is core. Do not guarantee native notification parity.
- Navigation handoff to external Maps is a v3 recommendation, not proof of continuous tracking or flood-safe routing.
- Verify external source access, terms, quotas and freshness before integrating OpenWeatherMap, FloodHub, JPS, MetMalaysia or data.gov.my. Do not assume APIs/scraping remain available.
- Preserve the CP1 15-minute data-fetch target unless explicitly amended. Trigger flood alerts from verified external data and show stale/source-failure states.

## 7. Scope control and unresolved decisions

Prioritise CP1 MUST requirements. Citizen/Volunteer history, preparedness information and mission decline are lower priority. Chat, ratings, saved addresses, role switching and other prototype extras require explicit approval.

Out of core scope: government dispatch/BOMBA/PDRM integration, autonomous AI rescue decisions, biometric/government identity verification, non-flood disasters, offline/PWA functionality and guaranteed background GPS. Do not add PostgreSQL/another database, Redis, RAG, vector databases, LangChain, custom ML or unnecessary services without a genuine requirement.

Consult v3 section 38 for unresolved details: Admin auth, OTP operational/recovery policies, pending/approved access details, schemas/statuses, priority policy, AI contracts/model/prompt/retries, privacy/retention, external sources, browser support, notification guarantees and deployment/billing. Citizen/Volunteer OTP authentication and operational-only Volunteer ID are already locked and must not be reopened as unresolved by default.

## 8. Current status and Flutter preservation

CP1 is complete. CP2 has a Flutter foundation and unfinished authentication UI preview work, including existing uncommitted changes. No production auth/backend or new React/FastAPI implementation was found during the v3 review; inspect actual files before making later status claims.

`/mobile` is preserved historical Flutter prototype work. Do not delete, modify, reformat, update dependencies or continue features there unless the owner explicitly reopens it. Its password screens, fake OTP and document filename selection are historical previews, not the current authentication contract.

## 9. Incremental development and verification

For each authorised increment: inspect code and relevant v3 requirements, explain consequential choices/files, implement the smallest useful change, run appropriate checks, report evidence and limitations. Keep the student able to understand and defend the work. Avoid generating the entire application at once.

Recommended checks, selected when relevant:

- React type checking, lint/build, component/form/route accessibility tests and a small end-to-end suite.
- Firebase Emulator Suite/rules tests for ownership, private documents and pending/rejected/revoked Volunteer denial.
- Functions tests for approval/unique ID consistency, duplicate submissions, permitted transitions and concurrent mission claims.
- pytest for FastAPI/Pydantic and controlled AI failures, malformed output, stale results and retry/idempotency behaviour.
- Deterministic priority tests after policy approval; no tests that imply unapproved weights are final.
- Real-phone permission/lifecycle/navigation/upload/push checks. Phone-sized desktop previews are not sufficient evidence for mobile browser behaviour.
- Small controlled evaluation of roughly 50–100 simulated multilingual SOS messages; retain a held-out subset and report extraction errors, hallucinations, schema validity, latency and usage. No real identifiers.

No feature is complete merely because the UI renders. Do not claim availability/performance targets or test success without evidence.

## 10. Immediate next increment and Git

Architecture and authentication are approved; documentation is updated. **Do not start implementation until the owner approves the next increment.**

The recommended next step after approval is Node/package environment inspection and a minimal user-web foundation with routing, role selection and approved visual tokens. Resolve relevant browser/permission details before production integration. Do not automatically scaffold admin-web, FastAPI, Firebase resources or a complete schema.

Keep commits small and meaningful. Preserve unrelated/pre-existing edits. Never commit secrets. Do not commit or deploy unless authorised. Report changed files, behaviour, verification and remaining decisions at completion.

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
