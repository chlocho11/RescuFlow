# User flow fixes implementation plan

> Execute with subagent-driven-development, exclusive file ownership, lead review
> and separate local feature commits. All eight tasks are owner approved.

**Goal:** Complete the eight approved user-flow corrections through real adapters.
**Architecture:** Existing React/Vite/Firebase/Supabase/Google Maps; no deployment.
**Tech stack:** TypeScript, Vitest, PostgreSQL trusted commands/RLS, PowerShell test runner.
**Spec:** [Approved design](../specs/2026-11-22-user-flow-fixes-design.md).

## Work and ownership

Lead owns shared shell/routing/styles, migration numbering, integration, review,
commits and status evidence. Each implementer gets one task and explicit files.
Shared workspace is authorised, with no overlapping edits. Preserve original
Firebase newline edit, .vscode, untracked ReviewerPage and sign-in Word document.

For every task: inspect actual source; add meaningful failing tests; implement;
run focused tests/type/lint/build as relevant; review; check normal entry; commit;
record limitations and a short viewing guide. No repeated permission gates.

| Step | Main files / contract | Completion evidence |
| --- | --- | --- |
| 1 | common/profileContact.ts; real SosForm/SosDetails integration tests | Narrow owned profile projection; defaults/edit override/next request/UID/error tests; normal SOS contact display |
| 2 | new scroll restoration helper; UserShell/navigation/MobilePage; VolunteerHome/FloodHome slots | App Back + browser Back, delayed Home data, role/frame/focus; DOM and browser layout order |
| 3 | warning cache/manual refresh service and hooks; NearbyTownReadings/nearbyStationReadings | Fresh public MET fetch, request bounds, last-known failure retention, dates, no fake active expired warning; JPS file reload only |
| 4 | Citizen owned rescue event provider; notificationData/useNotifications; shell/bottom nav; Track/Alerts | Actual status history/source failures/read receipts; one shared normal source; UID isolation; badge counts and in-app notice outside Track |
| 5 | auth Account/onboardingService/access tests; AGENTS owner rule | Approved acknowledged/unacknowledged direct Home for Google/email; pending/rejected denial; safe intent |
| 6 | LiveMissions, UserApp/navigation/Home links, bottom nav | Canonical views and redirected legacy links; accept moves to Active; private mission sheet/progress/directions preserved |
| 7 | private communication migration 202611220001, SQL tests, feature service/UI and Track/mission integration | Participant/eligibility/size/idempotency/completion/privacy tests; live updates; phone only active private assignment; no preview sends |
| 8 | map-summary migration 202611220002, SQL tests, VolunteerMap/basemap marker contract | Server coarse projection; unauthorised denial, no private fields; status/own-marker legend, list and map fallback |

## Verification and reporting

- [x] Verify/commit steps 1–8 separately; update execution ledger with exact checks.
- [x] Run full user-web suite (also covers Admin) with scripts/test-user-web.ps1.
- [x] Both builds/lint and relevant local SQL checks; record blocked runtimes.
- [x] Update current checklist/catalogue with local versus deployed status.
- [x] Finish with commits, view links and unverified/blocked work. No push/deploy.

Executed 22 November. See the [ledger](../../reports/2026-11-22-user-flow-fixes-ledger.md) and [report](../../reports/2026-11-22-user-flow-fixes-report.md). Hosted migrations/live chat/case pins and physical-device acceptance remain separate; completion here refers to local implementation and recorded verification.
