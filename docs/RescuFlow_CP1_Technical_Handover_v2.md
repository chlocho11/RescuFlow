# RescuFlow — Technical Handover (CP1 → CP2), v2

**For:** another AI assistant (ChatGPT / Codex) with no access to earlier conversations.
**Owner:** Chong Wei En Chloe (Student ID 24024945), BSc (Hons) Computer Science, Sunway University, Malaysia. Supervisor: Charis Kwan Shwu Chen.

**Primary source:** the submitted *Capstone Project 1 Proposal* PDF (105 pages, dated 5 August 2026, Semester May 2026, supervisor-reviewed). This v2 replaces an earlier handover that was written without the PDF. Where the PDF and Chloe's earlier chat notes differ, the PDF is treated as the document of record and the difference is flagged.

## Tags

- **[CONFIRMED]** – stated as a decision, requirement, or scope boundary in the submitted proposal.
- **[WANT]** – in the proposal as a "Want" (nice-to-have) requirement, not a "Must".
- **[PROPOSED]** – described in the proposal as a plan or design but not locked down in detail.
- **[DEFERRED / OUT OF SCOPE]** – explicitly excluded or not planned.
- **[TO DECIDE]** – open question; the proposal does not answer it.
- **[INCONSISTENT]** – the proposal contradicts itself or an earlier note; needs Chloe's ruling.
- **[MY OBSERVATION]** – my own comment, not from the proposal. Treat as a suggestion only.

## What I did and did not read

Read in full: the abstract, Chapter 1 (introduction, problem, objectives, scope), Section 2.3–2.7 of the literature review, Chapter 3 (methodology, architecture, requirements, data dictionary, prototype descriptions), the CP2 work plan, and the reference list heading. Skimmed: the reviews of existing apps (MyDIMS, myCuaca, InfoBanjir, NERV, Tokyo Bousai, myResponder). Looked at as images: the citizen and admin activity diagrams and the main sequence diagram.
**Not inspected:** the use case diagram, volunteer activity/registration diagrams, the volunteer-registration and real-time-alert sequence diagrams, the Gantt charts, and the UI screenshots (Figures 94–124). I only have the text descriptions of those screens. The architecture diagram (Figure 85) is not visible in the PDF I received; only its caption and the surrounding text are. The PDF has no reviewer comments or annotations I could extract, so the supervisor's feedback is unknown.

---

## 1. Project background, problem statement, objectives

**[CONFIRMED] Name and title.** The proposal spells the project **RescuFlow**. Cover title: *"An AI-Assisted Geospatial Platform for Real-Time Flood Monitoring with Integrated Victim Reporting and Rescue Coordination."* [INCONSISTENT] Chloe's earlier notes recorded a slightly different final title ("…Flood Monitoring and Victim-to-Volunteer Rescue Coordination"). Ask which is current; the PDF cover is what was submitted.

**Background (from Chapter 1).**
- Malaysia has the highest flood risk in ASEAN (2012–2019: 281 deaths, 3M+ affected, nearly US$2B damage). About 29,800 km² (9% of land) is at risk, affecting about 4.82M people. Over RM17B was spent on mitigation 2005–2020, yet floods are getting more frequent.
- Motivating event: the **December 2021 Klang Valley flash flood** (seven states, 54 deaths, 71,000+ displaced, about RM6.5B damage). Rescue requests were scattered across WhatsApp, Facebook, and Twitter; volunteer teams were documented responding to the same victims twice while critical cases got no help.
- Existing systems: InfoBanjir (233 rainfall and 190 water-level stations, refreshes every 15–30 min) gives data but no rescue requests or volunteer coordination. SaveME999 connects citizens to government services but has no volunteer coordination or shared map. NADMA Directive No. 20 is for government agencies, not independent volunteers/NGOs such as MERCY Malaysia.

**[CONFIRMED] Problem statement: four problems.** (An earlier note said five; the PDF says four.)
1. No structured intake channel for rescue requests.
2. No mission-locking mechanism, so multiple volunteers go to the same case while higher-priority ones are unattended, and no feedback on whether a victim was reached.
3. No dynamic prioritisation, so coordinators have no objective basis for who needs help first.
4. No shared operational map showing who is responding and who has been reached.

**[CONFIRMED] Research question.** How can a mobile application integrating real-time alerts, AI-assisted SOS intake, real-time shared mapping, and volunteer mission locking improve the speed and accuracy of community-led flood rescue coordination in Malaysia?

**[CONFIRMED] Objectives.**
1. Mobile app for flood victims to submit structured SOS requests with location, victim count, vulnerability indicators, and images in real time.
2. AI-assisted message processing (Gemini API) that turns unstructured panic text into structured rescue data.
3. Shared operational map with real-time SOS pins, volunteer positions, flood risk layers, and shelter locations, accessible to all user roles.
4. Volunteer dispatch with mission locking that prevents duplicate responses and tracks status from acceptance to completion.
5. Dynamic priority scoring that continuously ranks active SOS cases by victim count, vulnerability, flood severity, and elapsed waiting time.

**Research significance (claimed).** First proposed system combining citizen SOS, AI message parsing, dynamic priority scoring, shared map, and mission locking for Malaysian floods; handles Malay–English mixed panic text; supports SDG 11.

## 2. Target users and roles

All **[CONFIRMED]**.

| Role | Platform | What they do |
|---|---|---|
| Citizen | Flutter mobile app | Register, view weather/flood info and map, submit SOS, track rescue, view history |
| Volunteer | Same Flutter app, volunteer mode | Register with IC + certificates, get admin approval and a Volunteer ID, view/accept missions, navigate, update status |
| Admin | React + Vite web dashboard | Review and approve/reject SOS, approve volunteers, monitor missions, monitor flood/weather data |

The Users record stores `role` as one of citizen / volunteer / admin. Sub-roles (for example super-admin) are not mentioned **[TO DECIDE]**.

## 3. System and user flows

**3.1 App entry [CONFIRMED].** On first launch the user selects **Citizen** or **Volunteer** mode (CFR1/VFR1), then logs in or registers. The app then renders the interface for the role Firebase Auth returns.

**3.2 Citizen flow [CONFIRMED, from prototype text + Figure 87].**
1. Register: full name, mobile number, NRIC → SMS OTP → set password. Log in with mobile number and password.
2. Home dashboard: flood risk level, rainfall, water level, short-term forecast, quick buttons (SOS, flood preparedness info).
3. Map: **Flood layer** (shelters, rain radar, flood-prone areas) and **Cases layer** (active SOS pins colour-coded by priority).
4. SOS: a reminder screen (genuine emergencies only, plus hotline numbers) → SOS form. Location is captured automatically from GPS. Form asks emergency type, urgency level, flood water level, estimated number of affected people, presence of vulnerable groups, optional photos, and a text description.
5. Request history with filters (all / active / rejected). Opening a request shows tracking.
6. Status timeline: **Pending → Accepted → On the Way → Reached → Completed**. A rejected request shows the admin's reason. The prototype also lets the victim **chat with the dispatched volunteer** and view their details.
7. After completion the activity and sequence diagrams show the citizen **rating/feedback** the rescue.
8. "More" tab: profile, saved addresses, role switching, emergency contacts, notification preferences, about.

**3.3 Volunteer registration [CONFIRMED].** Select volunteer mode → full name, mobile, NRIC → SMS OTP → email + upload IC and certificates → admin reviews → on approval the system emails a **unique Volunteer ID** → volunteer logs in with Volunteer ID + password. Volunteers cannot access the system before approval because they respond to real emergencies.

**3.4 Volunteer mission flow [CONFIRMED].** Home (flood risks, rescue summary, weather, notifications) → Map with Flood and Cases layers plus a list of validated cases (each card: location, estimated victims, description, AI-generated priority level, time since submission) → Mission Details (location, description, images, number of people, vulnerability indicators, AI structured summary, priority) → **Accept** → mission is locked → GPS navigation to the victim → update status On the Way / Reached / Completed → mission history.

**3.5 Admin flow [CONFIRMED, Figure 90 + prototype text].** Login → dashboard → review SOS details → if fake/invalid: reject with a required reason (shown to the citizen); if valid: approve, which updates the volunteer and citizen apps → monitor status → when a volunteer confirms completion, admin marks the SOS resolved.

**3.6 End-to-end sequence [CONFIRMED, Figure 91].**
1. Citizen submits SOS → backend saves to Firestore → citizen gets confirmation → admin dashboard is notified.
2. If valid: admin approves → SOS status set to approved → volunteers are notified and updated.
3. Volunteer fetches the mission list → accepts → backend **locks** the mission in Firestore → volunteer updates status → arrived → citizen sees real-time status → volunteer marks complete → status complete → citizen notified → citizen submits a rating.
4. If invalid: admin rejects → status set to rejected.

## 4. Features included

**Citizen (CFR).** Must: CFR1 mode selection; CFR2 registration (name, phone, OTP); CFR3 login by phone; CFR4 location permission; CFR5 real-time weather dashboard; CFR6 flood map with alert layers; CFR7 flood alert push notifications; CFR8 SOS submission (description, number trapped, auto GPS); CFR9 real-time rescue tracking. Want: CFR10 emergency/preparedness info; CFR11 request history.

**Volunteer (VFR).** Must: VFR1 mode selection; VFR2 registration (details, IC upload, certificates); VFR3 approval email with Volunteer ID; VFR4 login by Volunteer ID; VFR5 new-mission push; VFR6 mission list; VFR7 mission map; VFR8 accept mission with lock; VFR9 GPS navigation; VFR10 status update (on the way / arrived / completed); VFR11 flood alert push. Want: VFR12 decline mission (returns it to the list); VFR13 mission history.

**System (SFR), all Must.** SFR1 fetch flood data every 15 min (APIs + InfoBanjir scraping); SFR2 Gemini classification/parsing of SOS text; SFR3 priority score from severity, number of people, location; SFR4 mission locking; SFR5 push notifications on flood alerts and status changes.

**Non-functional (NFR).** Must: response within 3 s (NFR1); passwords encrypted and HTTPS (NFR2); 99% uptime (NFR3); a new citizen can submit an SOS within 3 minutes without training (NFR4); surge scalability (NFR5); flood alerts only from verified external data (NFR6). Want: Flutter/Firebase best practices (NFR7); Android 8.0+ and iOS 13+ (NFR8).

**In the prototype but not in the requirement tables [INCONSISTENT / TO DECIDE whether in scope]:** victim–volunteer chat; post-rescue rating; saved addresses; role switching; notification preferences; hotline shortcut (the comparison table ticks it for RescuFlow); Figure 87/91 rating step.

## 5. Excluded or deferred

**[DEFERRED / OUT OF SCOPE] stated in Section 1.3:**
- No dispatch of government emergency services (BOMBA, PDRM); not a replacement for official response.
- **No offline functionality**; needs stable internet. (Table 5 also marks offline map as ✘ for RescuFlow.)
- The AI module only assists intake; it makes no autonomous rescue decisions.
- Volunteer verification is certificate/IC submission only; no biometric or government-database checks.
- Flood scenarios only; not generalised to other disasters.
- Table 5 also marks "crowd crisis reports" as ✘ for RescuFlow.

**Reasons:** the proposal gives a reason only implicitly (limited scope, viva defensibility). Reasons for the individual exclusions are **[NOT STATED]**. Nothing in the proposal is labelled "future work" or "deferred"; I did not invent any. Features seen in other apps (training modules, leaderboard, AED map) appear only as literature observations, not as RescuFlow decisions.

## 6. Technical architecture and stack

**[CONFIRMED] Architecture.** Client–server with three parts: clients, Firebase backend, external data sources.
- Clients: one Flutter app (citizen + volunteer, role-based UI) and a separate React + Vite admin web dashboard.
- Backend: Firebase Auth, Cloud Firestore, Cloud Functions (Node.js, core business logic), Cloud Messaging (FCM), Cloud Scheduler (15-min data fetch), Storage, Hosting. Serverless to scale during flood surges.
- External: Google Maps, Google FloodHub, OpenWeatherMap, MetMalaysia API, data.gov.my, JPS InfoBanjir (scraped), JPS Selangor portal (scraped), Gemini API.

**[CONFIRMED] Stack table (Section 3.3.1).**

| Category | Tool |
|---|---|
| Mobile | Flutter (Dart), iOS + Android from one codebase |
| Web admin | React + Vite, hosted on Firebase Hosting |
| Auth | Firebase Authentication |
| DB | Cloud Firestore |
| Files | Firebase Storage (SOS photos, volunteer certificates) |
| Server logic | Cloud Functions (Node.js): Gemini calls, scraping, scheduled fetches, risk score computation, FCM triggers |
| Push | FCM |
| Maps | Google Maps SDK |
| Weather | OpenWeatherMap API |
| Flood forecast | Google FloodHub API (predicted inundation up to 7 days) |
| River levels | JPS Public InfoBanjir (national), JPS Selangor Portal (scraped) |
| Open data | data.gov.my (hazard zones, evacuation centres) |
| AI | Gemini API |
| Proximity | GeoFire / Geohash on Firestore |
| Tools | Git + GitHub, VS Code + Android Studio, Figma, Flutter Test + Jest, Postman (to test Gemini calls) |
| Process | Agile Scrum (sprints of 1–4 weeks) |

## 7. Frontend structure

- **Flutter app [CONFIRMED]:** mode-selection screen → auth screens → role-based interface. Citizen areas: Home, Map (Flood / Cases), SOS (reminder → form), Requests (history + status), More. Volunteer areas: Home, Map (Flood / Cases) with mission list, Mission Details/Accept, Active Mission (lock + navigation), Mission History, More. Volunteer and citizen UIs share layout and navigation but use **different colour themes** to distinguish roles.
- **Admin web [CONFIRMED]:** Live Ops, Case Review (detail panel slides in), SOS Approval Queue, Volunteer Approvals, Mission Monitoring, Weather and Alerts.
- Designs exist as **Figma** prototypes for all three UIs (Figures 94–124). CP2 plan says to follow them.
- [TO DECIDE] Flutter state management, folder structure, navigation package, React component structure. The TOC lists "3.6.4 Application Navigation" but I found no such section in the body.
- [UNCERTAIN] Chloe's earlier notes mention a monochrome palette (white/black/one coral accent) and Source Sans Pro for the admin dashboard, from HTML prototypes in earlier chats. The PDF does not state a palette. Check the Figma file before choosing design tokens.

## 8. Backend architecture

**[CONFIRMED] Cloud Functions (Node.js) responsibilities:** SOS text parsing and classification via Gemini; priority score computation; mission-lock enforcement ("prevents multiple volunteers accepting the same request simultaneously"); scraping InfoBanjir / JPS Selangor; scheduled fetch of external data every 15 min via Cloud Scheduler; FCM triggers. Testing: Flutter Test for priority scoring and locking logic; Postman for Gemini calls; Jest for web.

[TO DECIDE] Function names and triggers (Firestore trigger vs HTTPS callable), retry/error handling for external APIs, how scraped data is normalised.

## 9. Firestore design

**[CONFIRMED] Data dictionary (Section 3.5.4): six collections.** Max lengths come from the dictionary.

**Users** – `userId` (Auth UID, unique), `name`, `phone` (unique, citizens), `email` (unique, volunteers/admins), `role` (citizen|volunteer|admin), `volunteerId` (unique, issued on approval), `accountStatus` (active|pending|rejected), `fcmToken`, `createdAt`, `updatedAt`.

**Volunteer Profiles** – `volunteerId` (references the volunteer's `userId`), `icNumber` (12 digits, unique), `certificationUrls` (array), `skills`, `approvedAt`, `approvedBy`, `rejectedAt`, `rejectionReason`.

**SOS Requests** – `requestId`, `citizenId`, `description` (500), `aiParsedDescription` (500), `numberOfPeople`, `latitude`, `longitude`, `address` (reverse-geocoded), `priorityScore` (integer), `imageUrl`, `status` (pending|approved|rejected|in_progress|completed), `validatedBy`, `validatedAt`, `rejectionReason`, `createdAt`.

**Missions** – `missionId`, `requestId`, `volunteerId`, `isLocked` (bool), `status` (accepted|on_the_way|arrived|completed), `acceptedAt`, `completedAt`, `notes`. A mission document is created when a volunteer accepts an approved SOS.

**Flood Alerts** – `alertId`, `location`, `state`, `alertLevel` (normal|warning|danger), `description`, `fetchedAt`.

**Notifications** – `notificationId`, `userId`, `type` (flood_alert|new_mission|sos_status_update|account_approved|account_rejected), `title`, `body`, `isRead`, `relatedId`, `sentAt`.

**Relationships.** Users 1—1 Volunteer Profiles (via userId); Users (citizen) 1—N SOS Requests (`citizenId`); SOS Requests 1—1 Missions (`requestId`); Users (volunteer) 1—N Missions; Users 1—N Notifications; Notifications.`relatedId` points to an alert, mission, or request.

**Gaps and inconsistencies in the schema [INCONSISTENT / TO DECIDE]:**
- The SOS form collects emergency type, urgency level, flood water level, and vulnerable-group flag, but **SOS Requests has no fields for them**. Vulnerability and flood severity are also scoring inputs.
- No field or collection for victim–volunteer **chat**, citizen **ratings/feedback**, or **volunteer live location** (needed for the "volunteer positions" map layer and proximity matching).
- The stack table says Firestore stores shelter locations, river levels, and flood zone data, but the dictionary has no collections for them.
- NRIC is collected from citizens in the prototype but there is no `nric` field on Users; CFR2 lists only name, phone, OTP.
- `volunteerId` means two different things: the human-facing Volunteer ID on Users, and a reference to `userId` in Volunteer Profiles and Missions (max length 28 vs 20).
- Where the GeoFire geohash is stored is not specified.

## 10. Authentication and authorization

- **[CONFIRMED]** Firebase Auth for all roles. After login, the app retrieves the assigned role and renders the matching interface. Admin web has its own login (Figure 90).
- **[CONFIRMED]** Citizens: SMS OTP verification, then set password; log in by mobile number + password.
- **[CONFIRMED]** Volunteers: SMS OTP, then email + IC + certificates; admin approval; log in with **Volunteer ID + password**. `accountStatus` pending/active/rejected gates access.
- **[CONFIRMED]** Admins use email (Users.email is for "volunteers and admins").
- **[TO DECIDE]** How Volunteer ID login maps onto Firebase Auth (Auth normally uses email/phone); how roles are enforced (custom claims vs Firestore `role`); how admin accounts are created; whether "role switching" in the citizen More page lets one account be both citizen and volunteer; OTP provider.

## 11. Volunteer / case claiming workflow

- **[CONFIRMED]** Only **admin-approved** SOS are visible to volunteers. Volunteers see a list/map, review details, and tap Accept. The system **locks** the mission (Missions.`isLocked`) so each request is handled by one responding team. Status then moves accepted → on_the_way → arrived → completed.
- **[CONFIRMED]** Lock logic runs in Cloud Functions, not on the client.
- **[CONFIRMED]** Admin normally does **not** assign volunteers manually; volunteers self-accept. (Chloe's earlier notes described manual assignment as an escalation for unclaimed critical cases; the PDF only says "not performed manually under normal conditions". The escalation detail is **[UNVERIFIED]**.)
- **[WANT]** VFR12: a volunteer can decline a mission, returning it to the list.
- **[TO DECIDE]** Lock timeout / release if a volunteer abandons; whether a volunteer can hold several missions; what happens to `SOS.status` at lock time (the dictionary has `in_progress`, but the transition is not described); naming mismatch "Reached" (UI) vs `arrived` (data); how "reached" and "completed" are confirmed.
- **[MY OBSERVATION]** Two volunteers can tap Accept at the same moment, so the lock should be an atomic server-side operation (Firestore transaction inside a Cloud Function). The proposal says Cloud Functions enforce it but does not name the mechanism.

## 12. SOS priority and matching logic

- **[CONFIRMED]** Gemini parses unstructured, noisy, often mixed Malay–English SOS text (the proposal's example: "ned hlp now wtaer rse fst 3 org stuck nenek xleh jln rumah blkg sekolah taman") into structured data and produces a priority score/level. The literature review's rationale is "normalise first, then extract".
- **[CONFIRMED]** Scoring factors: Objective 5 says victim count, vulnerability, flood severity, and elapsed waiting time, continuously re-ranked. SFR3 says severity, number of people, and location. [INCONSISTENT] elapsed time and vulnerability appear only in the objective; location only in SFR3.
- **[CONFIRMED]** Cases are shown colour-coded by priority; volunteer mission lists show an "AI-generated priority level". `priorityScore` is a 3-digit integer.
- **[CONFIRMED]** Admin sees the priority score and an AI summary before approving. AI never dispatches.
- **[PROPOSED]** GeoFire/Geohash radius queries find volunteers within a **configurable distance** of an SOS.
- **[TO DECIDE]** The formula and weights, number of priority levels, who computes the score (pure Gemini output vs a deterministic function using Gemini-extracted fields), when it is recomputed for the waiting-time factor, the default radius, whether distance affects ordering, and the Gemini prompt/JSON schema and fallback if Gemini fails or returns inconsistent output (the proposal lists this as a risk).
- The literature review cites a CNN-BiLSTM urgency classifier and the myResponder radii (400 m on foot, 1.5 km by vehicle) as background only. They are not RescuFlow decisions.

## 13. Notification design

- **[CONFIRMED]** FCM push. Triggers: flood alert in the user's area (citizens CFR7, volunteers VFR11); new validated mission (VFR5, "nearby" per the stack table); SOS/rescue status changes for citizens (SFR5); account approved/rejected.
- **[CONFIRMED]** Notifications are logged in the Notifications collection (types listed in section 9); `fcmToken` is stored on Users.
- **[CONFIRMED]** Flood alerts are only triggered from verified external data (NFR6).
- **[CONFIRMED]** The approval email contains the Volunteer ID (VFR3). [TO DECIDE] the email-sending mechanism. The PDF does not name one (earlier chat notes mentioned Nodemailer; unverified).
- **[TO DECIDE]** Thresholds that turn data into `normal/warning/danger`, geofencing radius for flood alerts, notification preferences behaviour, throttling. A "real-time alert sequence diagram" (Figure 93) exists in the PDF; I could not view it.

## 14. Map and location functionality

- **[CONFIRMED]** Google Maps SDK for rendering, real-time GPS capture, and volunteer navigation routing.
- **[CONFIRMED]** Citizen and volunteer map: **Flood layer** (shelters, rain radar, flood-prone areas, flood risk) and **Cases layer** (colour-coded SOS pins). Admin Live Ops: full-screen live map of SOS pins, volunteer positions, and shelters, with a case list on the right.
- **[CONFIRMED]** SOS location is captured automatically from GPS and reverse-geocoded to `address`.
- **[PROPOSED]** Geohash radius queries for volunteer proximity (CP2 week 7–8).
- **[TO DECIDE]** Reverse-geocoding service; location precision shown to other users; update frequency of volunteer positions and battery impact; whether citizens can see volunteer positions (Objective 3 says shared map "accessible to all user roles").
- **[MY OBSERVATION]** The citizen Cases layer shows other people's active SOS pins; privacy of those locations is not discussed.

## 15. Admin functionality

All **[CONFIRMED]** (web, desk-oriented): **Live Ops** (live map + active case list with location, priority, status); **Case Review** (slide-in panel: full SOS, priority score, AI summary, approve or reject; rejection requires a reason shown to the citizen); **SOS Approval Queue** (table, filter tabs pending/approved/rejected); **Volunteer Approvals** (table with IC number and uploaded certificates, approve/reject; approval issues the Volunteer ID); **Mission Monitoring** (ongoing and completed missions; mark a case resolved after the volunteer confirms); **Weather and Alerts** (live alert feed by area, connection status of each external source, table of station water levels; kept separate from Live Ops to verify data accuracy). Manual volunteer assignment is not part of normal operation (see section 11). Anything beyond this (user management, analytics, audit log) is **[TO DECIDE]**.

## 16. External APIs and services

| Service | Use | Notes |
|---|---|---|
| Google Maps SDK | Map, GPS, navigation | |
| OpenWeatherMap API | Weather/rainfall overlay and citizen weather dashboard | |
| Google FloodHub API | Flood risk/inundation layer (up to 7 days ahead) | |
| JPS Public InfoBanjir | River water levels, national | **No public API; scraped in Cloud Functions** |
| JPS Selangor Portal | More granular Selangor river data | Scraped via Cloud Functions |
| MetMalaysia API | Official weather warnings | Named in the architecture text but missing from the stack table and Section 2.6 [INCONSISTENT] |
| data.gov.my | Evacuation centre coordinates/capacity, hazard zones, supplementary JPS datasets | Section 2.6 lists the provider as the Malaysian Meteorological Department, which looks like a labelling error [MY OBSERVATION] |
| Gemini API | SOS parsing, priority scoring | |
| Firebase suite | Auth, Firestore, Functions, FCM, Storage, Hosting, Scheduler | |

[INCONSISTENT] The stack table says scraping targets JPS Selangor; the architecture text says it targets JPS InfoBanjir. Also an InfoBanjir station-count mismatch (233 rainfall + 190 water-level in Chapter 1 vs "200 stations" in the stack table). API keys, quotas, costs, and terms of use for scraping: **[NOT STATED]**.

## 17. Security considerations and Firebase rules

- **[CONFIRMED]** NFR2: passwords encrypted; all data over HTTPS. Role-based access control through Firebase Auth. Volunteers are vetted (IC + certificates + admin approval). SOS requests are admin-validated before volunteers see them (also a defence against fake requests, which the admin activity diagram handles). Alerts only from verified data.
- **[NOT STATED]** Firestore Security Rules and Storage rules were **not written or described** in the proposal. The CP2 risk table only says "incorrect role handling exposing restricted functions".
- **[MY OBSERVATION]** Points to design before coding: the IC number and certificate files are sensitive personal data (restrict reads to the owner and admins); only admins may set `status`, `accountStatus`, `role`, and `isLocked`; citizens should read only their own SOS, but the Cases layer needs approved cases readable by volunteers (and possibly citizens); Gemini and external API keys must live only in Cloud Functions; scraping may be fragile or restricted.

## 18. Important technical decisions and why

All **[CONFIRMED]** unless noted; reasons are from the proposal.
- **Agile Scrum:** AI parsing and priority scoring need repeated testing/adjustment; requirements unlikely to be fully known upfront.
- **Figma:** low- and high-fidelity prototypes and linked-frame flows before coding.
- **Flutter:** one codebase for Android and iOS to reach the widest range of victims and volunteers; fast UI building across roles.
- **React + Vite web admin:** admins work at a desk; a browser dashboard is better for review and monitoring.
- **Firebase (serverless):** no server to maintain; scales automatically during floods.
- **Firestore:** real-time listeners keep the map and statuses live without refresh.
- **Cloud Functions hold the logic:** Gemini calls, priority scoring, and lock enforcement run server-side.
- **Scraping:** used for InfoBanjir because no public API exists.
- **Admin approval before dispatch:** filters fake requests; volunteers cannot self-activate because they respond to real emergencies.
- **AI scope:** assists intake only, no autonomous rescue decisions (viva defensibility).
- **Per-role colour themes** to distinguish citizen and volunteer apps.
- **From earlier chat notes (not in the PDF):** keep the literature-review/methodology boundary strict; avoid terms like "dynamic dispatch" and "incident triage" for the AI role; build UI-first with mock data and wire Firebase Auth from day one.

## 19. Problems, limitations, risks

**Stated limitations (Section 1.3):** needs internet; no government-service dispatch; certificate-only volunteer verification; flood-only; AI is assistive.
**Risks stated in the CP2 work plan:** Flutter/React–Firebase incompatibility; UI drifting from approved prototypes; underestimating admin dashboard complexity; incorrect role handling exposing restricted functions; external data sources unavailable or changing format; inconsistent AI parsing of informal text; inaccurate radius queries hurting volunteer matching; data-flow mismatches during integration; undetected logic errors; incomplete requirement coverage in tests; user testing not representing real emergencies; incomplete documentation.
**From the literature review (other apps' weaknesses, relevant to design):** late or missing push notifications (NERV); unstable map pages (Tokyo Bousai); no location-specific alert control (myCuaca); volunteer ignoring alerts and uneven volunteer coverage at night or in remote areas (myResponder).
**[MY OBSERVATION]** The biggest risks I see for CP2: scraped data breaking; schema gaps (section 9); undefined priority formula; sensitive-data rules not yet designed; SMS OTP cost/provider choice.

## 20. Other things that matter during implementation

- NFR targets: 3-second responses; SOS submittable in under 3 minutes by a first-time user; Android 8.0+, iOS 13+.
- The comparison table (Table 5) lists what RescuFlow claims to have: structured SOS form, geolocation, photo upload, AI parsing, priority scoring, SOS pins, volunteer map location, flood layer, shelter locator, mission acceptance/locking/status tracking, volunteer vetting, admin dashboard, push and proximity alerts, hotline shortcut, multi-role, Malaysia focus. Not claimed: crowd crisis reports, offline map. Features claimed there should exist in the CP2 demo.
- Hotline shortcut is claimed in Table 5 but is not in the functional requirements. The SOS entry screen shows hotline numbers.
- Chloe's working style: casual and brief; wants plain-language explanations before full solutions, step-by-step troubleshooting, ready-to-use working code, analogies; short human-readable writing. Corrects bluntly; expects sensible independent judgment. Formal English is required for documents and anything supervisor-facing.
- The CP2 report will need the same tone and vocabulary as the proposal: "AI-assisted", "geospatial", "real-time", "rescue coordination".
- Tooling change: Chloe previously planned Claude Code with a `CLAUDE.md`; for Codex the equivalent is an `AGENTS.md` **[MY OBSERVATION]**.

## 21. Status at end of CP1

- **[CONFIRMED]** The CP1 proposal was written and dated 5 August 2026 (105 pages: abstract; Chapter 1 introduction; Chapter 2 literature review of MyDIMS, myCuaca, InfoBanjir, NERV, Tokyo Bousai, myResponder; Chapter 3 methodology; Chapter 4 work plan; references). It is marked "Reviewed".
- Design artefacts done: Figma prototypes for all three interfaces; use case, activity, and sequence diagrams; data dictionary; requirement tables; CP1 and CP2 Gantt charts.
- **Nothing is implemented.** No code, Firebase project, or API keys are described.
- Not in the PDF and unknown here: supervisor feedback and mark, any required revisions, whether surveys were used in the final report (earlier notes mentioned citizen and volunteer survey forms; the proposal does not use survey results), and exact CP2 progress so far. CP2 was planned to start around 14 September 2026 [UNCERTAIN, date from earlier notes], so it may already be under way.

## 22. Recommended implementation order for CP2

**[CONFIRMED] The proposal's CP2 plan (14 weeks):**

| Weeks | Activity |
|---|---|
| W1 | Dev environment, Firebase project, **Auth set up from the start** |
| W1–W2 | Citizen + volunteer mobile UI with **mock data**, matching the CP1 prototypes |
| W2–W3 | Admin dashboard UI with mock data |
| W3–W4 | Firebase Auth integration and role-based access (citizen, volunteer, admin) |
| W4–W5 | Flood monitoring module: external flood/weather data on the map |
| W5–W6 | SOS reporting module with AI-assisted parsing and priority scoring |
| W7–W8 | Map and geospatial integration across all interfaces; radius-based queries |
| W8–W9 | End-to-end workflow integration with push notifications |
| W9–W10 | Unit and integration testing |
| W10–W11 | Functional testing against requirements |
| W11 | User testing (citizen and volunteer apps) |
| W11–W13 | Final report writing |
| W13–W14 | Viva slides and demo preparation |

**[MY OBSERVATION] Suggested adjustments (not decided; confirm with Chloe):**
1. Before W1 coding, close the open decisions below, especially schema gaps, Volunteer ID login, and the priority formula, and write them into `AGENTS.md`.
2. Write Firestore Security Rules alongside the Auth/RBAC step (W3–W4), not at the end.
3. Build the mission-claim step as an atomic server-side operation and unit-test it early (the plan already calls for testing it).
4. Prototype the Gemini prompt in Postman with Malay–English samples before wiring it in W5–W6, and define a fallback score when Gemini fails.
5. Spike the InfoBanjir/JPS scraping early; it is the most likely external failure.
6. Check progress against this calendar, since CP2 may already have started.

## Consolidated list: still to decide

1. Official title wording (PDF cover vs earlier notes).
2. Whether chat, rating, saved addresses, role switching, notification preferences, and hotline shortcut are in scope for CP2.
3. Schema additions: SOS form fields, chat, ratings, volunteer location, shelters/river levels/flood zones, geohash, NRIC.
4. Auth: Volunteer ID mapping, role enforcement, admin account creation, OTP provider.
5. Priority formula, levels, weights, recomputation, Gemini prompt/schema and failure fallback.
6. Claim details: timeout/release, multiple missions, status naming (Reached vs arrived), `in_progress` transition.
7. Notification thresholds, radii, email mechanism.
8. Security rules and privacy of citizen locations and IC/certificate data.
9. Map details: reverse geocoding, volunteer location update frequency, who sees volunteer positions.
10. Scraping target(s) and legality/stability; MetMalaysia API access.
11. Design tokens (Figma vs earlier monochrome/coral notes).
12. Flutter/React project structure and state management.

## Questions to ask Chloe first

1. Which title is current, and can you share the Figma file/link and the Gantt chart?
2. What feedback did your supervisor give on the proposal?
3. Where are you in CP2 now (start date and anything already built)?
4. Which of the prototype-only features (chat, rating, role switching) do you want in the CP2 build?
5. Do you want volunteers' Volunteer ID login implemented as a custom mapping onto Firebase Auth, or changed to email login?
