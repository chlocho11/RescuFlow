# RescuFlow design specification

## Active owner-approved direction — 25 October 2026

The owner approved the revised Citizen Home styling and its continuation page by page. Home is recorded in commit `4c4d858`. The Map direction was previewed, revised and authorised for implementation; its rendered implementation still awaits review. This section supersedes older conflicting palette/navigation guidance below; it does not approve a whole-app restyle in one operation. See [the migration roadmap](docs/superpowers/plans/2026-10-25-whole-app-design-migration.md).

- Muted blue `#365F7D`, pale weather background `#EAF0F4`, white working surfaces, near-black `#1C1C1E` text and dark `#3F454A` supporting text. System sans-serif; approximately 19–21px section titles, 15–16px body/row titles and 12–14px supporting text. Retain solid colours; no gradients or decorative emergency effects.
- White grouped content uses 20px outer corners, 18px padding, inset dividers and restrained downward shadows. Small actions and category tiles use 8–10px corners. The Home header has a slight shadow, no wordmark and a descending-length menu glyph. Preserve original content through redesign unless the owner explicitly removes a duplicate.
- Home order: rainfall/short forecast, river level, warning, Rescue/Shelters/Preparedness category links, map, nearby warnings and owned-request information. The duplicate shelter list was explicitly removed. View alert uses muted red `#B95159`, compact 4px/8px padding and a 44px minimum touch height.
- Owner-approved navigation amendment: **Home | Map | SOS | Track | Alerts** replaces Call with rescue intake. Emergency Contacts remains in the drawer. One `BottomNavigation` component owns destinations and spacing. Black outline icons; SOS has a muted-red outline only, no filled icon box. Volunteer retains its existing five destinations.
- Citizen Map has no top Home header or location bar. It uses a slim Flood/Cases switch, a collapsible left multi-select layer panel, and explicit View list access to grouped enabled records. No default bottom summary. Selecting a pin/list row opens item details; Back to list restores list position. Sheets enter/exit smoothly and respect reduced motion. Remove the prominent Delayed badge, retain observation/source freshness text.
- Public Cases views contain only approved, public-safe approximate records; private case details remain restricted. Development examples do not establish production publication/security. The Citizen map has a replaceable public-data source with no production fixture fallback. Source-level sample provenance remains visible where examples are shown.
- Google sign-in is the current approved identity mechanism; phone contact is unverified unless independently verified. Visual work does not establish persistent profiles, rescue commands or Volunteer eligibility.

## Earlier override — 15 October 2026 (superseded where inconsistent above)

The owner's latest native iOS visual-system replacement and page-by-page implementation request supersedes the earlier slate proposal and the historical 13 October reference below. The UI/UX Product Specification v1 still governs product flow. Technical/security constraints remain governed by AGENTS.md and v3. See [the implemented frontend guide](docs/Frontend_Experience.md).

- Citizen and Volunteer share one accent: **RescuFlow blue `#2563EB`**, with `#EFF6FF` selected/tinted surfaces. Admin belongs to the same system, retaining a charcoal `#222A32` navigation rail and light workspace.
- Surfaces: white `#FFFFFF`, page `#F5F6F8`, supporting neutral `#F1F3F6`. Ink `#1C1C1E`, secondary text `#626B78` (contrast refinement of the initial `#6B7280`), divider `#E5E7EB`. Actionable boundaries use stronger contrast than dividers.
- Semantic colours: green approved/completed `#248A55`, yellow caution/review, orange elevated warning `#D97706`, red emergency/high priority `#D52D3D` (contrast refinement of the initial `#DC3545`), grey unavailable/inactive. Badge text uses darker companion colours on solid tints. Every state has a readable label.
- Citizen/Volunteer use `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, sans-serif`. Main-tab large titles are 34px/700; detail navigation titles are 17px/600. Body/input text is 17px, subheadlines 15px, footnotes 13px and captions 12px. Admin retains Source Sans 3 with compact desktop tables and panels.
- Mobile grouped background is `#F2F2F7`, surfaces white, secondary prose `#636368` for contrast and muted icons `#8E8E93`. Tab-bar separators use `#C6C6C8`; inset row separators are quieter. Phone gutters are 16px, groups 13px radius and related rows share a container. Main buttons use 12px corners and 50px height; compact actions retain at least 44px targets.
- **No gradients anywhere in the active application.** Use solid surfaces and semantic tints. No fake phone status bars, glass effects or decorative colour transitions.
- `MobilePage.tsx` provides compact back navigation and large-title variants. Page-specific JSX and scoped CSS own each composition, overriding inherited `experience.css` / `ios.css` without changing other pages during a page commit. Home, grouped Settings, progress-first mission details, Messages-style chat and edge-to-edge maps have separate layouts. Admin has dedicated desktop wrappers. See [the actual commit sequence](docs/Frontend_Page_Contributions.md).
- Timeline timestamps come only from actual scenario events. Future stages are explicitly labelled “Not reached” without timestamps. Current, completed and upcoming stages have distinct text/icon treatments.
- Public Citizen Home is the landing page. Navigation: **Home | Map | Call | Track | Alerts**. Call opens contact selection. Secondary destinations use the drawer. No notification bell.
- Volunteer navigation: **Home | Missions | Map | Activity | More**. Active missions lead; weather does not dominate.
- Admin is desktop-first: dominant operational map, compact navigation, contextual panels, and dedicated queues/tables. Overview is a concise attention summary, not a decorative analytics dashboard.
- Four supplied screenshot collages inform map/sheet hierarchy, compact tracking, row-based settings and desktop map/list coordination. They do not authorize transport features, payments, saved places, unsupported ETA, flood-safe routing or continuously live tracking.
- The owner's additional Apple Health, Maps, Settings and activity references establish grouped containers, inset lists and readable hierarchy. [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) informs these patterns; the owner's solid-colour/no-gradient instruction takes precedence over current Apple material effects.
- Synthetic records and development-only access do not imply backend completion. All operational privacy and locking must be enforced by future trusted services.

## Historical reference — superseded where inconsistent above

Approved React-era direction: 13 October 2026.

## Authority and scope

This document defines the approved visual and interaction language for the React + Vite + TypeScript RescuFlow applications. [AGENTS.md](AGENTS.md) and the [v3 architecture handover](docs/RescuFlow_CP2_Architecture_Handover_v3.md) govern functionality, authentication, security and scope.

Citizen and Volunteer share the mobile-first user-web component language. Admin uses the same typography and tokens with desktop-oriented layouts. This specification does not imply that these applications or components have been implemented.

CP1/Figma establishes required content, fields, information architecture and flow; its old visual styling is not the target. Approved CP2 authentication amendments take precedence. `/mobile` remains historical Flutter prototype work and must not be changed as part of this design migration.

## Visual direction and principles

A calm, precise flood-rescue interface: light neutral backgrounds, white working surfaces, readable dark text, restrained rounded controls and purposeful spacing. Apple-inspired clarity informs hierarchy and wording; RescuFlow retains its own role colours and product font.

- Make the next action obvious and urgent information easy to find.
- Prioritise emergency tasks over statistics, supporting content or decoration.
- Use meaningful grouping, not a card around every element.
- Identify roles and states with words/icons as well as colour.
- Separate confirmed server state from estimates, processing state and stale observations.
- Explain permission failures and recovery where the user encounters them.
- Keep the component language consistent across roles and screens.
- Default to a light scheme. Dark mode requires a separately approved, tested palette.

## Colour tokens

| Token | Value | Usage |
| --- | --- | --- |
| Citizen | `#B44343` | Citizen primary actions and identity |
| Volunteer | `#244F80` | Volunteer primary actions and identity |
| Background | `#F6F8FA` | Page canvas |
| Surface | `#FFFFFF` | Forms, cards, sheets and navigation |
| Ink | `#182B3A` | Primary text |
| Secondary | `#526271` | Supporting text |
| Divider | `#D9E1E5` | Quiet surface boundaries |
| On role action | `#FFFFFF` | Text/icons on filled role buttons |

Preserve Citizen red and Volunteer blue. White text against these colours has approximately 5.49:1 and 8.38:1 contrast respectively. This does not certify all component states; verify actual combinations.

Define separate semantic tokens for error, warning and success/completion when components are implemented. Their exact values are not locked here. Never derive priority, error or completion meaning from the user's role colour. Input boundaries and focus indicators need stronger contrast than the subtle divider token. Decorative boundaries may remain quiet; actionable controls must be identifiable.

## Typography

**Source Sans 3 remains the active RescuFlow product font.** Do not replace it with a system UI font stack. Bundle licensed font assets for the React application when authorised; existing Flutter font assets and licence remain untouched. A generic sans-serif fallback is only a loading/failure fallback, not the design choice.

Use 400 for ordinary text and 600 for headings, buttons and emphasis.

| Role | Size | Guidance |
| --- | --- | --- |
| Page heading | 28–32px | Semibold; line height around 1.2 |
| Section heading | 20–22px | Semibold; line height around 1.3 |
| Body / form input | 16–17px | Regular; line height around 1.45–1.5 |
| Button | 16–17px | Semibold; permit wrapping |
| Supporting metadata | 14px | Regular; readable contrast |

Implement scalable units and respect zoom/text enlargement. Do not compress text to fit fixed-height containers. Keep operational copy left-aligned, use sentence case, and avoid excessive tracking, all-caps labels or tiny grey instructions.

## Spacing, grid and responsive layout

Use a 4px-based spacing scale: **4, 8, 12, 16, 24, 32, 48**. A 20px form gap/phone gutter is an intentional multiple of the same base.

- Phone gutters: 20px, reducing to 16px on narrow screens.
- Form field separation: approximately 20px; section separation: 24–32px.
- Card padding: 16–24px according to content density.
- Authentication and single-column forms: approximately 480px maximum content width.
- Maps and operational views expand into useful desktop layouts rather than a fixed phone frame.
- Content may reflow at fit-driven breakpoints; no framework-specific breakpoint values are locked.

Account for browser keyboards, safe-area insets, dynamic viewport height and sticky controls. Provide enough bottom space so actions/navigation never obscure the final field or content. Do not simulate a phone's status bar or device frame inside the application.

## Buttons and action hierarchy

Primary buttons use **12px corners**, role colour, white text and a minimum height of 52–56px. Allow content-driven height when labels wrap. Secondary actions use quiet surfaces or clear outlines; text actions remain readable with generous hit areas. Icon controls have at least 48×48px hit areas and accessible names.

Use one dominant action per task. Citizen emergency access is explicitly labelled **Request rescue**; a telephone icon must not ambiguously represent SOS submission. Hotline calls and rescue requests are distinct actions.

Keep loading labels informative and prevent duplicate activation without hiding progress. Explain validation errors instead of relying on unexplained disabled buttons. Distinguish pressed, focused, disabled, loading and error states. Avoid heavy shadows, ornamental arrows and pill shapes on every control.

## Cards, lists and surfaces

Use **16px card corners** for meaningful objects such as an active request, mission summary or flood advisory. Repeated settings/notifications use grouped rows with restrained dividers. Not every statistic needs a separate card.

Use white surfaces and quiet borders. Subtle elevation is reserved for floating map controls and overlays; ordinary content does not need a shadow. Avoid nested cards, decorative KPI grids and rounded containers solely to fill space.

## Forms and authentication

Use visible, persistent labels, single-column flow, explicit required/optional guidance and errors adjacent to the affected field. Place concise supporting instructions before they are needed. Inputs use 12px corners and generous touch height. Selection controls wrap with sufficiently large targets; placeholders never replace labels.

- Role selection precedes authentication; Citizen appears first with Volunteer equally clear.
- Citizen and Volunteer register/log in with Firebase Phone Authentication: phone number + OTP.
- No Citizen password setup/login or Volunteer ID/password login.
- OTP uses one accessible input supporting paste/autofill. Length, verification, expiry and resend follow Firebase's actual contract; do not hard-code the historical preview assumption.
- Describe the action precisely: **Send code**, **Verify phone number**, **Change phone number**.
- Volunteer profile/contact information and IC/certificates follow authentication. Pending applicants stay restricted until approval.
- Volunteer ID is an operational identifier, not a credential. Successful OTP verification does not mean Volunteer approval.
- Admin authentication remains a separate unresolved architecture decision.

Preserve required CP1 content without importing irrelevant reference fields. Use **Full name as shown on your IC** rather than imposing First name/Last name or adding date of birth without a requirement.

Document selection shows filenames, removal, upload progress and recoverable errors when actual uploads exist. Optional SOS photos must not dominate the form or block durable emergency receipt unnecessarily. Show location permission, accuracy/unavailability and recovery honestly; do not present unverified fallback data as GPS.

## Navigation and role distinction

Use labelled mobile bottom navigation for the approved destinations. Citizen tracking and Volunteer missions may use task-appropriate labels while retaining the required information architecture. Active destinations use the role accent plus a visible selection treatment.

Place Request rescue prominently on Citizen Home and within easy reach of other relevant Citizen screens. Avoid an unexplained floating centre icon competing with navigation. Authentication and focused forms reduce unrelated navigation clutter; users retain clear back/recovery paths.

Desktop layouts may use a rail/header; Admin is desktop-first. Use one consistent icon family with matching weight, roughly 20–24px glyphs and larger hit areas. Icons supplement labels rather than replace important instructions. Do not mix emoji, mismatched line icons and decorative emergency emblems.

Citizen uses red actions and a Citizen label, with rescue intake/tracking emphasis. Volunteer uses blue actions and a Volunteer label, with validated missions/progress emphasis. Pending Volunteers see an application-status experience, not an operational dashboard. Colour and route selection never confer permissions.

## Progress, priority, freshness and approval

These are separate presentation dimensions:

| Dimension | Treatment |
| --- | --- |
| Request/mission progress | Labelled timeline with confirmed timestamps; vertical on narrow screens |
| Priority | Compact text badge with a supporting icon and separate semantic tokens |
| Freshness | Explicit update time and stale/disconnected treatment |
| Volunteer approval | Dedicated pending/approved/rejected presentation with permitted next steps |

Do not invent final priority categories or operational enums through visual design; consult the approved domain decisions. Show current/completed steps distinctly without conveying progress through colour alone. Do not mark request receipt as approval or mission acceptance.

Missing AI analysis must not look like low urgency. Location freshness is distinct from current server-confirmed mission status. Rejection explanations must remain visible and readable.

## Maps and progressive disclosure

Map-first views use a small number of controls and readable detail sheets:

- Clear Flood/Cases selection and labelled legend.
- Accessible location/layer controls and a list alternative to pins.
- Mostly opaque white sheets with explicit expand/close controls; dragging is optional, never the sole interaction.
- One coherent list-to-detail transition rather than stacked sheets.
- On desktop, a map plus side panel using the same content hierarchy.
- Keep provider attribution visible and controls clear of navigation/actions.

Avoid glass effects behind operational text, gesture-only navigation, tiny filter chips, colour-only markers and case carousels as the only browsing method. Location/map controls must not disclose private victim information beyond the authorised view.

Only show routes, ETA or live-position treatments when supported by reliable data and approved functionality. External navigation may suspend browser tracking. Never imply flood-safe routing, guaranteed background GPS or continuously live positions.

## Writing and feedback

Apple-inspired writing means clear, conversational and helpful language, not promotional copy. State what happened and what the user can do next.

| Purpose | Example wording |
| --- | --- |
| Phone entry | Enter your phone number |
| OTP action | Send code / Verify phone number |
| SOS final action | Request rescue |
| Durable receipt | Request received — awaiting review |
| Volunteer claim | Accept mission |
| Pending application | Your application is awaiting review |
| Stale observation | Location last updated 5 minutes ago |
| Permission recovery | Allow location access in your browser, then try again |

Examples apply only when the corresponding state is true. Do not say a code was sent, a file uploaded or rescue accepted before confirmation. Avoid “Welcome back” before knowing the user, unexplained “Error,” invented waiting-time promises, unnecessary exclamation marks and threats in emergency instructions.

Use inline feedback for field errors and persistent notices for important ongoing state. Preserve incomplete form input on recoverable errors where safe; do not store OTP or sensitive identity information casually in browser storage. Reserve modal alerts for decisions needing attention, not every update.

## Accessibility and interaction checks

Verify 320px narrow layouts, phone/tablet/desktop reflow, enlarged text/zoom, keyboard navigation, screen-reader labels/status announcements and visible focus. Body text should meet at least 4.5:1 contrast; essential control boundaries/indicators should meet applicable non-text contrast requirements. Never use colour alone.

All primary touch interactions have at least 48px targets with adequate separation. Sheets need accessible focus handling, dismissal and return focus. Sticky areas must not cover content. Use native keyboard/input affordances; do not build a custom numeric keyboard from a screenshot.

Respect reduced motion. Keep transitions short and functional; no entrance animation sequences, looping emergency pulses or movement that distracts from SOS tasks. Real-phone testing remains necessary for permissions, keyboards, lifecycle, file selection and push; desktop phone-sized previews are insufficient.

## Reference adoption and anti-patterns

The supplied screenshots inform patterns, not literal reproduction:

- New phone/profile references: focused headings, visible labels, a clear primary action and simple back navigation. Reject copied branding, heavy button shadows, unrelated fields and vague action labels.
- Product-form reference: orderly field rhythm and clear submission. Reject oversized upload areas and low-contrast placeholder-only guidance.
- Welcome reference: concise introduction and entry action. Reject a mandatory illustration carousel or marketing delay before role selection.
- Map/directions reference: map-to-sheet hierarchy and compact controls. Reject glass-heavy operational text, unnecessary travel modes and unsupported ETA.
- CP1/Figma home, SOS, map, tracking and settings screens: retain required content/flows and useful grouping. Reject tiny controls, ambiguous floating phone actions, nested cards and cramped timelines.

Chat, ratings, saved addresses, role switching and other prototype extras do not enter scope through a reference screenshot. Source screenshots remain read-only reference material.

GetDesign's Apple analysis and the installed Apple reference contribute hierarchy/restraint, not Apple's single-blue palette, cinematic imagery, oversized marketing sections or product-specific fonts. Preserve Source Sans 3 and both role identities. No excessive gradients, hero imagery, dashboard decoration or unverified emergency claims.

## Provenance and remaining details

- Approved direction: owner's screenshot review and typography refinement, 13 October 2026.
- [GetDesign Apple reference](https://getdesign.md/apple/design-md): independent analysis, not an official RescuFlow specification.
- [Apple Writing for interfaces](https://developer.apple.com/videos/play/wwdc2022/10037/): wording guidance.
- [Source Sans 3](https://github.com/adobe-fonts/source-sans/tree/release/TTF); historical licence reference: `mobile/assets/fonts/LICENSE.md`.

Exact semantic colour values, component state tokens and fit-driven breakpoints require contrast/interaction checks during authorised implementation. Final priority/status models, OTP operational policies and backend contracts remain governed by v3 and are not invented here. No React implementation, Flutter changes or design-system packages are authorised by this document update.


### C02 owner revision: persistent category sheet (25 October 2026)

This supersedes earlier C02 notes about an initially absent sheet, grouped lists and a View list action. Keep the white sheet visible in collapsed and expanded states. Its category buttons select independent lists for flood warnings, water level, rainfall, shelters/PPS and forecast; Cases mode shows approved public cases. Category selection expands the sheet. Use grey list tiles with 10px corners inside the white sheet. Animate expansion and respect reduced motion. Collapse retains the handle and categories.

Layer checkboxes control map overlays only; clearing them does not remove category records or selected details. Remove both View list in the layer panel and the separate list tool. Keep source/freshness metadata and the replaceable public-data interface. Lower Flood/Cases to 28px from the map top. No live-data/backend integration is added by this visual revision. C02 remains awaiting owner review; no next page or commit yet.


### C02 review correction: footer and Cases cards (25 October 2026)

Remove the exposed map-credit strip below the information sheet: anchor the sheet at the navigation boundary and size the basemap above it so Google attribution remains visible. Override shared Citizen bottom padding only on Map to avoid document overflow. Cases list now expands on mode selection into horizontally swipeable, scroll-snapping cards: urgency, operational status, approximate area/title, people and situation summary, plus View for existing in-map detail. Public citizen names remain excluded. Flood categories retain their vertical grey rows. Cards use existing public-safe service records; no backend or real-data integration is implied. Await owner review before commit or the next page.


### Approved access screens — 25 October 2026

Owner approved Choose your role, email/password alongside Google, IC for both Citizen and Volunteer,
16px inputs/buttons, 22px role cards, 24px guest dialog, and flat #408CCF primary buttons. No app logo.
Role heading slides upward once (14px/400ms), disabled with reduced motion. Keep access pages outside
the map/Home shell. Guest SOS/Track uses a modal; cancellation returns Home. Onboarding and Volunteer
approval are separate from authentication. Real profile persistence is not connected in this increment.


### Approved SOS and tracking revision — 26 October 2026

Use the revised owner-approved boards: compact embedded location map, explicit Use my location,
manual map/coordinate placement and reconfirmation after changes; blue Details/Review/Sent progress;
red #B95159 rescue actions; white 20px grouped review boxes on a pale background; 16px controls and
28px task headings. Keep original citizen facts apart from reported assessment and later priority.
Tracking uses compact filtered rows, centred vertical-timeline dialogs before assignment/after
completion and a full detail page with a small reported-position map after assignment. No ratings,
automatic dispatch, guaranteed ETA or live/background-location claims. Keep the single shared
Home/Map/SOS/Track/Alerts navigation. Development preview controls are isolated and absent in builds.

### SOS refinement — 26 October 2026

Set manually opens a full-screen map picker with a centred pin, search field, contextual GPS
control and bottom confirmation sheet. Confirm commits the selected point; cancelling preserves
the previous value. Manual pin placement is the owner's current choice while Google project
billing blocks geocoding. Do not change billing. Keep the address lookup adapter replaceable.
Review and original-submission details retain photo holders and request-specific name/phone.
Contact edits do not modify the profile. IC remains excluded. Dialog Close stays at top right
while content scrolls. Real profile persistence and uploads remain integration work.

### Citizen Alerts — owner-approved simplification, 26 October 2026

One chronological notification list, no category tabs/search. Flood/weather warnings use yellow
warning symbols; rescue updates use blue bells. Rows show title, short message and time. Unread
uses stronger title weight, a quiet tint and a dot with an accessible label; read uses regular
weight/white. Opening details marks read through NotificationSource. Details contain the full
message, relevant area/request context and MYT time; no source section or View map action.
Use existing Home typography, 20px grouped surfaces and shared navigation. Admin remains unchanged.
Development examples are labelled and isolated; persistent feeds/read receipts remain backend work.

### Left navigation and Home alarm — approved 26 October 2026

Replace the bottom menu dialog with a full-height left drawer: dim backdrop, sticky Menu/Close
header, grouped white Account/Emergency/Preferences/About rows, readable inset dividers and role-
appropriate destinations. Guests see Sign in / Create account; sign-out remains a real auth action.
No synthetic Verified badge or operational availability toggle. Native dialog contains focus; Escape,
backdrop and Close dismiss it. Restore focus after dismissal and release page scroll lock. Reduced
motion disables the entrance animation. Drawer content scrolls on shorter devices.

Home shortcuts are Request rescue | Emergency alarm, then Shelters | Preparedness guide. Existing
weather, river, warnings, map and request content remains. Narrow phones retain the existing single-
column fallback. Emergency alarm is guest-accessible at /alarm and opens without playing. A separate
Sound alarm tap starts local audio; Stop remains available even during startup. Info explains device
sound limitations. Stop on route exit, pagehide or hidden document. Never imply this sends an SOS,
alerts a rescue service, overrides silent mode, or guarantees background/locked-screen audio.
