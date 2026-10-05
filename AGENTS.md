# AGENTS.md — RescuFlow CP2 Development Guide

## 1. Project Overview

RescuFlow is a Final Year Capstone Project developed at Sunway University.

Project title:

"An AI-Assisted Geospatial Platform for Real-Time Flood Monitoring with Integrated Victim Reporting and Rescue Coordination"

Capstone Project 1 (CP1) completed the research, requirements analysis, system design, architecture, database design, diagrams, Figma prototypes, and development planning.

Capstone Project 2 (CP2) is the implementation, testing, evaluation, and refinement stage.

IMPORTANT:
At the beginning of CP2, no production implementation exists yet.
Do not assume that features described in CP1 have already been implemented.

The CP1 proposal is the authoritative source for project requirements and scope.

---

## 2. Problem Being Solved

During major floods in Malaysia, rescue requests may be scattered across platforms such as WhatsApp, Facebook, and other social media.

This creates several coordination problems:

1. No structured intake channel for rescue requests.
2. Duplicate volunteer responses because there is no mission-locking mechanism.
3. No dynamic method of prioritising rescue cases.
4. No shared operational map showing rescue requests and response progress.

RescuFlow aims to provide a shared platform connecting:

- Citizens requiring rescue
- Community volunteers
- Administrators coordinating and validating operations

---

## 3. Core Project Objectives

The system must support the following major objectives:

1. Structured SOS submission by flood victims.
2. AI-assisted interpretation of unstructured emergency messages.
3. Shared geospatial operational mapping.
4. Volunteer mission acceptance with mission locking.
5. Dynamic priority scoring of active SOS requests.

The AI component is ASSISTIVE.

It must not autonomously make rescue or dispatch decisions.

---

## 4. User Roles

### Citizen

Platform:
Flutter mobile application.

Main responsibilities/features:

- Register and log in.
- Grant location permission.
- View current weather/flood information.
- View flood and rescue information on a map.
- Submit structured SOS requests.
- Automatically attach GPS location to SOS requests.
- Track rescue request status.
- Receive relevant notifications.

### Volunteer

Platform:
Same Flutter application with volunteer-specific UI.

Main responsibilities/features:

- Register as a volunteer.
- Upload identification and relevant certificates.
- Wait for administrator approval.
- Receive a unique Volunteer ID after approval.
- Log in after approval.
- View validated rescue missions.
- View missions geographically.
- Accept an available mission.
- Navigate to the victim.
- Update mission status.
- Receive relevant notifications.

### Administrator

Platform:
Separate React + Vite web application.

Main responsibilities/features:

- Review SOS requests.
- Approve or reject SOS requests.
- Review volunteer applications.
- Approve or reject volunteers.
- Monitor active missions.
- Monitor flood/weather information.
- Monitor operational activity through the admin dashboard.

---

## 5. Confirmed Technology Stack

### Mobile

- Flutter
- Dart
- One mobile codebase for Citizen and Volunteer

### Admin Web

- React
- Vite

### Backend

Firebase:

- Firebase Authentication
- Cloud Firestore
- Firebase Storage
- Firebase Cloud Functions
- Firebase Cloud Messaging (FCM)
- Firebase Hosting
- Cloud Scheduler

Cloud Functions use Node.js.

### AI

- Gemini API

Primary AI responsibility:

- Normalise unstructured/panic SOS text.
- Extract useful structured information.
- Assist SOS classification/processing.

Do not allow the LLM alone to make autonomous rescue decisions.

### Maps / Geospatial

- Google Maps SDK
- GPS/location services
- Geohash / GeoFire-style proximity querying

### External Data

Planned sources include:

- OpenWeatherMap
- Google FloodHub
- JPS Public InfoBanjir
- JPS Selangor
- MetMalaysia
- data.gov.my

Some external integrations may require investigation during CP2.

Do not assume an API is currently available or stable without verifying it.

---

## 6. Core Functional Requirements

Prioritise requirements marked as MUST in CP1.

### Citizen MUST Features

- Mode selection
- Registration
- Login
- Location permission
- Weather dashboard
- Flood map / alert layers
- Flood notifications
- SOS submission
- Real-time rescue tracking

### Volunteer MUST Features

- Mode selection
- Registration
- IC/certificate submission
- Administrator approval
- Volunteer ID
- Login
- New mission notifications
- Mission list
- Mission map
- Mission acceptance
- Mission locking
- GPS navigation
- Mission status updates
- Flood notifications

### System MUST Features

- External flood data retrieval
- AI-assisted SOS parsing/classification
- Priority scoring
- Mission locking
- Push notifications

---

## 7. Lower-Priority / WANT Features

The following should NOT take priority over core requirements:

- Citizen request history
- Volunteer mission history
- Emergency/preparedness information
- Mission decline functionality

Other prototype ideas such as:

- victim-volunteer chat
- post-rescue rating
- saved addresses
- role switching
- notification preferences

must NOT automatically be treated as required CP2 features.

Ask before implementing them.

---

## 8. Explicitly Out of Scope

Do NOT implement these unless the project scope is formally changed:

- Government emergency-service dispatch
- BOMBA/PDRM integration
- Offline operation
- Autonomous AI rescue decisions
- Biometric volunteer verification
- Government identity database verification
- Non-flood disaster support

RescuFlow is currently flood-specific.

---

## 9. Planned High-Level Architecture

Clients:

Flutter Mobile App
    |
    |-- Citizen UI
    |
    `-- Volunteer UI

React + Vite Admin Dashboard

        |
        v

Firebase Backend

- Authentication
- Firestore
- Storage
- Cloud Functions
- FCM
- Scheduler

        |
        v

External Services

- Gemini
- Google Maps
- Flood/weather APIs
- Government/open datasets

---

## 10. Firestore Baseline

CP1 proposed the following main collections:

- users
- volunteerProfiles
- sosRequests
- missions
- floodAlerts
- notifications

However:

DO NOT blindly implement the CP1 data dictionary.

Several schema gaps were identified during the CP1-to-CP2 handover.

Examples include:

- emergency type
- urgency
- flood water level
- vulnerability indicators
- volunteer live location
- geohash/location querying
- shelter/flood datasets

These must be resolved during implementation design.

Any significant schema change should be explained before implementation.

---

## 11. SOS Workflow

Expected high-level flow:

Citizen submits SOS
        ↓
SOS stored
        ↓
AI assists with text processing
        ↓
Priority calculated
        ↓
Admin reviews request
        ↓
Approved / Rejected
        ↓
Approved case becomes visible to volunteers
        ↓
Volunteer accepts
        ↓
Mission is atomically locked
        ↓
Volunteer travels to victim
        ↓
Status updates
        ↓
Mission completed
        ↓
Case resolved

SOS status naming must remain consistent across frontend, backend, and database.

Do not invent new states without discussing them first.

---

## 12. Mission Locking

Mission locking is a critical RescuFlow feature.

Two volunteers must NOT successfully claim the same mission.

The final implementation should enforce locking server-side.

Prefer an atomic Firestore transaction / equivalent server-side operation through Cloud Functions rather than relying on client-side state.

Mission locking must eventually have automated tests.

---

## 13. Priority Scoring

The CP1 proposal identifies factors including:

- number of victims
- vulnerability
- flood severity
- elapsed waiting time

Other proposal sections also mention location.

The exact formula and weights were not finalised in CP1.

Therefore:

DO NOT invent a permanent scoring formula without discussion.

Preferred implementation direction:

1. Gemini assists in normalising/extracting structured information.
2. Structured values are validated.
3. Application logic calculates a deterministic priority score.
4. Waiting time may cause scores to change over time.
5. Administrators remain part of the validation process.

This preserves the project's "AI-assisted" scope rather than making AI an autonomous dispatcher.

---

## 14. Authentication

Firebase Authentication is the authentication platform.

Known requirements:

Citizen:
- phone/OTP registration
- phone-based login

Volunteer:
- registration
- admin approval
- unique Volunteer ID
- login using Volunteer ID according to CP1

Admin:
- administrator authentication

IMPORTANT:

The exact implementation of Volunteer ID login with Firebase Authentication is not yet resolved.

Do not create a fragile workaround without discussing the architecture first.

Role-based access must be enforced securely and not only hidden in the UI.

---

## 15. Security

Security must be considered during development, not added only at the end.

Important principles:

- Never expose Gemini or external service secrets in Flutter/React clients.
- Sensitive operations belong in Cloud Functions.
- Firestore Security Rules must enforce role-based access.
- Storage rules must protect uploaded documents.
- Volunteer IC/certification data is sensitive.
- Citizens must not be allowed to manipulate administrative fields.
- Volunteers must not be able to bypass mission locking.
- Client input must not be blindly trusted.

---

## 16. Development Approach

The project follows Agile/Scrum.

Development should be incremental.

Do NOT attempt to generate the entire application at once.

For each feature:

1. Inspect existing implementation.
2. Identify relevant requirements.
3. Explain the proposed approach.
4. Identify files that need modification.
5. Implement the smallest working increment.
6. Run formatting/static analysis/tests where applicable.
7. Verify existing functionality was not broken.
8. Summarise what changed.
9. Identify remaining work.

Prefer simple, maintainable implementations appropriate for a university capstone project.

Avoid unnecessary abstraction and overengineering.

---

## 17. Coding Expectations

Code should be:

- readable
- modular
- reasonably documented
- maintainable
- testable
- consistent with existing architecture

Do not:

- create duplicate services/repositories
- silently change database schemas
- silently change requirements
- add unnecessary dependencies
- hard-code API keys/secrets
- implement future features without being asked
- rewrite working modules unnecessarily
- hide errors with fake fallback data unless explicitly intended for mock/demo mode

If a major architectural decision is required, explain the alternatives before implementation.

---

## 18. Flutter Project Direction

Use a feature-oriented structure.

Initial direction:

lib/
  core/
  features/
  shared/

Example:

lib/
  core/
    config/
    routing/
    theme/
    services/

  features/
    auth/
    citizen/
    volunteer/
    sos/
    missions/
    map/
    notifications/

  shared/
    models/
    widgets/

Do not create empty architecture layers simply for the sake of architecture.

The structure may evolve as implementation grows.

State management and routing decisions should remain consistent once selected.

Current recommended starting direction:

- Riverpod for state management
- go_router for navigation

If a different approach is proposed, explain why before changing this direction.

---

## 19. Admin Project Direction

The administrator interface is a separate React + Vite application.

Do not start the admin dashboard until the current sprint requires it.

Its planned areas include:

- Live Ops
- Case Review
- SOS Approval Queue
- Volunteer Approvals
- Mission Monitoring
- Weather and Alerts

---

## 20. Testing

Testing is part of implementation.

Planned tools:

- Flutter Test
- Jest
- Postman where useful for API testing

High-priority logic requiring tests includes:

- priority scoring
- mission locking
- authentication/authorization behaviour
- SOS state transitions

Do not claim a feature is complete solely because the UI renders.

---

## 21. Git Workflow

Use Git throughout CP2.

Prefer small, meaningful commits.

Examples:

feat: initialise Flutter mobile application

feat: add citizen and volunteer role selection

feat: configure application routing

chore: configure Firebase

feat: add citizen authentication flow

fix: prevent duplicate mission claims

Do not bundle unrelated large changes into one commit where avoidable.

Never commit API keys, credentials, service-account files, or other secrets.

---

## 22. Source of Truth

Priority of information:

1. Submitted CP1 proposal
2. Confirmed CP2 decisions made after CP1
3. CP1 technical handover
4. Suggestions from AI assistants

If an AI suggestion conflicts with the submitted proposal, do not silently follow it.

Flag the conflict and ask before changing project scope or major requirements.

---

## 23. Current Development Status

Current status:

CP1:
COMPLETE

CP2 implementation:
NOT STARTED

Completed before implementation:

- research
- requirements
- architecture planning
- system models
- data dictionary
- Figma prototypes
- technology selection
- development plan

No existing production implementation should be assumed.

---

## 24. Immediate Sprint — Sprint 0

Current objective:

Create the initial working CP2 development foundation.

Priority order:

1. Create Git repository.
2. Initialise Flutter application.
3. Confirm application runs successfully.
4. Establish sensible project structure.
5. Configure routing.
6. Connect Flutter application to Firebase.
7. Create initial Citizen / Volunteer role-selection screen.
8. Navigate to role-specific login placeholders.
9. If time permits, begin the Citizen Home shell based on the approved Figma prototype.
10. Document current architecture and progress in README.

Do NOT implement during Sprint 0:

- Gemini integration
- priority scoring
- mission locking
- flood API integrations
- push notifications
- full Firestore schema
- admin dashboard
- complete authentication workflow

The objective of Sprint 0 is a clean, runnable foundation rather than maximum feature count.

---

## 25. How Codex Should Work With the Student

The project owner is a Computer Science student and must understand and defend the implementation during supervisor consultations and viva.

Do not merely generate large amounts of unexplained code.

When introducing an important concept:

- briefly explain what it does
- explain why it is needed in RescuFlow
- keep explanations practical
- identify important trade-offs

For large tasks, work incrementally rather than changing the entire repository in one operation.

When finishing a task, report:

1. What was implemented
2. Important files changed
3. How the implementation works
4. How it was verified
5. Remaining work / known limitations

The goal is not only to produce a working application.

The student must remain able to understand, explain, modify, test, and defend the system.