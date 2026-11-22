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
