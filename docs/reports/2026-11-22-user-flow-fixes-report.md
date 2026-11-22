# User-flow fixes — implementation and viewing guide

Owner approved all eight fixes on22November2026. Local commits only; no push or
deployment. [Approved design](../superpowers/specs/2026-11-22-user-flow-fixes-design.md)
and [execution plan](../superpowers/plans/2026-11-22-user-flow-fixes.md).

## 1. SOS contact

- Connected the normal SOS form to the authenticated Citizen's saved Profile
  name and phone. The query projects only contact and ownership/version fields;
  no IC or documents enter SOS contact. Existing RLS and verified identity apply.
- Contact is shown as details with explicit Edit. Edits stay in the request draft;
  a new request starts from saved defaults. Late loads cannot overwrite manual
  edits or acknowledged receipt; account changes clear the draft.
- Loading, missing-profile and failed-read states are distinct. Manual Edit stays
  available if saved contact cannot be loaded.
- Fresh lead checks: **5 files / 29 tests passed**, user-web build and focused lint
  exit0; known bundle advisory retained. Independent review found no issue.
- Live normal route: current browser account has no saved Citizen profile contact.
  Missing-profile fallback displayed; a labelled temporary request edit was applied,
  Profile remained unchanged, and a new SOS did not retain the edit. No profile or
  SOS was saved. Live nonempty saved-profile prefill is still to be checked with
  the owner's relevant Citizen account; controlled normal-form tests cover it.
- Evidence: [lead run](evidence/2026-11-22-flow-fixes/fix1-lead/run.json),
  [results](evidence/2026-11-22-flow-fixes/fix1-lead/results.json).

**Where to check:** [Citizen Profile](http://localhost:5173/profile) → verify/save
your own name and phone → [SOS](http://localhost:5173/sos) → Contact. Details should
already be filled. Edit changes this request only; a new request uses Profile again.
Use the same browser origin and Citizen account as your saved Profile.

![Labelled request-only contact edit test](evidence/2026-11-22-flow-fixes/fix1-contact-edit-test.jpg)

## Remaining approved steps

2. Home scroll restoration and Volunteer Home order.
3. Manual refresh and dated last-known nearby updates.
4. Citizen in-app rescue events and navigation badges.
5. Direct approved Volunteer login.
6. One canonical Missions page.
7. Private assigned chat/phone.
8. Safe available/ongoing case-map summaries.

Backend changes will be prepared/tested locally where possible, not deployed.

## 2. Home order and Back position

Volunteer Home now orders Dashboard, Available cases, Quick Actions, then Forecast.
Layout commit: 80b8532. Fifteen focused tests passed; normal Volunteer Home at
375 x 812 stayed within the frame with no horizontal overflow.

Home remembers each history entry's scroll position, scoped to the account and
role. Returning through an app Back link or browser Back restores that entry,
including when Home content loads later. Identity changes clear saved positions.
Twenty-six focused navigation/origin/auth tests passed; independent review clear.
Live Citizen SOS/Alarm Back restored the scrolled Home; Volunteer Home app Back
and browser history were checked. No SOS was saved and no alarm sounded.

**Where to check:** scroll down Citizen or Volunteer Home, open a shortcut, then
use Back. It should return to the same part of Home. In Volunteer Home, Dashboard
and Available cases appear above Quick Actions and Forecast.

## 3. Refresh latest and dated Nearby updates

Both Home variants have Refresh latest controls for official warnings and Nearby.
Official warnings use the existing public MET/data.gov.my feed on explicit click,
with an eight-second timeout, shared request and one-minute throttle. This does
not alter the hosted cache or notification subscription. Nearby reloads the saved
manual JPS files; it does not start a scraper or schedule. Previous readings keep
their actual value, source and observation date, including zero rainfall. Older
warnings are labelled Previous updates, never active alerts. Failures retain
last-known observations; account/town navigation remains unchanged.

Lead focused run: 30 tests in five files passed; extra cache-to-manual history
regression passed after review. Browser verified Refresh latest on Klang Home,
new warning check time, and dated 20 November JPS readings. No provider key or
hosted write was added. TypeScript/focused lint passed before the next feature's
in-progress tests changed shared files.

**Where to check:** Citizen or Volunteer Home → Official weather warnings or
Nearby updates → Refresh latest. Older station readings remain visible with their
real dates. View all expands within the same list. Current alerts still require
fresh data; a refresh does not turn an old observation into a new one.

## 4. In-app SOS events and navigation badges

Citizen Home, Track and Alerts now share one bounded five-second foreground
tracking read. New confirmed status events produce a generic in-app notice even
when Track is closed. Alerts counts unread events; Track counts affected requests.
Read receipts are shared in this browser and account; opening a request clears its
related events. Initial history gets badges without a burst of old popups. Hidden
tabs pause polling and resume on return; failed reads show unavailable.

Lead: six files / 24 tests passed, plus navigation badge tests in the five-file
Missions integration run. Independent review found no actionable defect. Live
Citizen Alerts displayed saved updates and the navigation showed two updated
requests and five unread events after one detail was read. No new hosted SOS or
mission transition was created in this increment; new-event while-Track-closed
behaviour was verified with the actual shell and controlled source tests.

**Where to check:** sign in as Citizen → Home. After a confirmed Admin/Volunteer
change, a notice and red counts appear within the foreground refresh interval.
Open Alerts to read an update, or Track to open its request. Push is unchanged.

## 5. Approved Volunteer entry

Approved Volunteers enter Home directly for both sign-in methods, including first
approval. Pending/rejected states remain restricted; failed eligibility reads allow
Retry. Acknowledgement is no longer an access condition. The operational ID is
preserved in the application record. AGENTS.md records this approved change.

Forty-three tests in three files, TypeScript and focused lint passed. Independent
review found no introduced defect. The currently signed-in approved browser account
was opened at /volunteer/account and redirected directly to /volunteer/home with
no approval screen. A fresh password/Google authentication was not repeated; both
methods and first/later approval are covered by controlled auth-flow tests.

**Where to check:** Volunteer sign-in → Home. Pending accounts still see their
application status. There is no four-digit or approval acknowledgement step.

## 6. One Volunteer Missions workspace

Volunteer navigation now says Missions. Available, Active and Completed are tabs
of one page; Home cases and My Missions link into it. A case opens in the same
contained sheet. Acceptance/progress moves to the relevant tab without opening a
separate details page. Legacy activity/details routes redirect with Back context.
A reviewed late-response navigation race was reproduced and fixed with lifecycle
and current-identity guards.

Lead four-file run: 26 tests passed, including the new late-response regression.
Live approved browser account: My Missions opened Active, Completed opened its
existing assigned history inside the frame with no document overflow, and the old
activity URL redirected to Missions/Active. No hosted acceptance/progress writes
were performed; acceptance and exact Google Maps destination passed controlled
normal-component tests. Existing maps/navigation remain separate from route safety.

**Where to check:** Volunteer Home → My Missions, or bottom Missions → Available,
Active, Completed. Home Available Cases uses the same workspace and sheet.

## 7. Private assigned chat and phone

Added trusted private conversation commands and a shared communication component
in Citizen Track and Volunteer mission details. Only the Citizen and assigned,
currently approved Volunteer can read it. Messages are validated, bounded to 2,000
characters, and use retry-safe IDs; failed text remains available. Phone links are
sanitized and active-assignment only. Completed conversations are read-only. The
real Chat route no longer uses scenario messages. Review caught a stuck-send retry
race; its regression now passes.

Lead four-file UI/service run: 21 tests passed. Both new SQL suites passed against
local Supabase and rolled back synthetic fixtures; no hosted records changed.
Build/type/lint exit 0 (existing advisory warnings retained). Independent SQL/UI
review found no further issue after the retry correction.

**Deployment boundary:** migration 202611220001 is prepared and applied to local
PostgreSQL only, not hosted. Therefore hosted two-account chat and actual phone
handoff are not verified. Current Citizen browser account also lacks its saved
Citizen Profile, so the normal Chat route correctly stops at profile completion.
No real message or phone call was sent. Local raw SQL application did not add a
Supabase migration-history entry; reconcile that before later CLI migration work.

**Where to check after an authorised hosted migration:** Citizen Track → assigned
request → Message/Call; Volunteer Missions → Active → open mission → Message/Call.
After Completed, only conversation history remains. Until migration deployment,
communication is unavailable rather than simulated.

## 8. Available and ongoing cases on Volunteer Map

Map → Cases now uses a dedicated approved-Volunteer projection, with Available,
Assigned, On the way and Assisting marker colours. Own assignments have a ring and
exact saved coordinates; other cases expose only rounded approximate areas and
limited emergency/people/status fields. Other assignments are read-only. Missing
coordinates stay in the list. Pagination shows confirmed counts and supports Load
more. Foreground polling is bounded and stops overlapping requests; failed reads
clear pins rather than keeping misleading state.

Lead four-file run: 23 tests passed, including a transport that ignores abort.
Local SQL tests passed and rolled back fixtures. Review found marker base styles
were missing outside the flood map; feature-scoped geometry/white icons/border were
added. Browser confirmed the real Google basemap, legend and honest unavailable
state (hosted RPC is not deployed). Frame width 640 stayed within the observed
718-pixel viewport without horizontal overflow. The viewport tool did not produce
the requested 375-pixel width in this check, so exact phone/pin rendering is still
pending; it is not counted as a real-phone test.

**Deployment boundary:** migration 202611220002 is prepared/applied locally only;
not hosted and not recorded in local CLI migration history. Actual hosted coloured
pins and multi-account map behaviour remain pending an authorised migration and
live check. No precise locations of other Volunteers are exposed.

**Where to check:** Volunteer Map → Cases. After migration deployment, open a pin
or listed case; available/own cases link to Missions. Other ongoing cases show a
read-only summary. Flood layers remain under Flood.
