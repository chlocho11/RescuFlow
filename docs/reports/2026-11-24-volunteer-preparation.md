# Volunteer preparation — 24 November 2026

Local implementation of Task 5 from the approved OpenAI integration plan. This
increment adds the Volunteer UI and its protected read adapter; it does not generate
AI results or deploy the earlier local migration.

## What changed

- The existing assigned mission sheet now contains **Preparation**, showing only
  recommendations returned by `get_mission_ai_resources` after explicit Admin review.
- Each entry shows its resource category, reason and required confirmation. Review
  and generation times are shown separately in MYT. This does not claim equipment
  availability, assignment of resources, safe routes or operational clearance.
- The section is absent before mission acceptance. Completed missions show a
  **Preparation record**. Stale guidance is labelled **Previous recommendations**
  with a warning to ask Admin to review current requirements.
- Missing/unreviewed results, transport failure, malformed output and denied access
  remain honest empty/unavailable states; there is no sample-resource fallback.
- The browser reads the trusted RPC only. The server continues enforcing approved
  assigned-UID access; the adapter checks verified Firebase UID before/after reads,
  validates bounded fields/categories/timestamps, and strips private Admin extras.
- Reads refresh every 15 seconds while visible, without overlapping. Resume and
  reconnect recheck the result. Failed/denied reads withdraw prior guidance, and
  changing account or mission immediately clears the previous result.
- Navigate, mission progress, older-mission lookup and chat remain in the existing
  sheet. No new page or body-level overlay was introduced.

## Actual verification

| Check | Result / evidence |
| --- | --- |
| Focused frontend regression | **5 files / 46 tests passed**; preparation adapter/component, normal mission route, existing mission controls and conversation transport. `evidence/2026-11-24-volunteer-preparation/final-green/` |
| Existing chat UI | **15 tests passed** in isolation; `chat-recheck/` |
| Shared app type/build/lint | Passed after fixing TypeScript's stale narrowing of `document.visibilityState`. Existing three shared lint warnings and bundle-size advisory remain. |
| Local PostgreSQL | `supabase/tests/sos_ai_preparation.sql` passed with ROLLBACK. Canonical resource category, explicit Admin review, assigned/approved access, pending/other/Citizen denial, completed record and input-version invalidation checked. |
| Fixture cleanup | Reports/jobs/assessments for this SQL fixture: **0 / 0 / 0**. No synthetic data retained in Supabase. |
| Browser layout | Actual Preparation component inside the existing Dialog/CSS, using a clearly labelled synthetic source. At 320 px, body and sheet widths were 320 px; the preparation section stayed within them. At 200% text, heading text was 32 px with no horizontal overflow. At 1440 px, sheet and shared frame both spanned x=400–1040 (640 px). |
| Read-only code review | No P1/P2 findings in access/identity handling, stale/history states, integration or scoped layout. |
| Signed-in normal route | Read-only check of an existing assigned Volunteer mission showed the Preparation section, honest unavailable state, progress and Navigate controls, and no horizontal document overflow. No mission or review command was sent. |

Test-first evidence is retained: initial adapter run had 3 intended missing-feature
failures, UI had 10, and normal-route integration had 4. An initial combined run
passed 60 tests but one unchanged chat test exceeded its 5-second timeout on the
slow machine. The unchanged chat file passed all 15 tests in isolation; no timeout
was raised or failure hidden. Final preparation/mission/transport regression then
passed all 46 tests. A collapsed-limitations assertion was corrected to open the
native disclosure before checking visibility.

Screenshot capture was unavailable: the tool rejected the output path, and the
single inline retry stalled and was stopped. Browser DOM measurements establish the
layout checks above; no screenshot or real-phone proof is claimed. The temporary
layout entry files were removed from `user-web/`, retained only as labelled evidence
in this report's evidence folder. The isolated test tab was closed and viewport
overrides reset.

The full application suite was not rerun for this narrow increment. The earlier
84-file/444-test run belongs to the overnight report. Unrelated concurrent changes
to weather, shelter, map and other screens were preserved and excluded from this
feature commit.

## Where to check, step by step

1. Open the local Volunteer app and sign in with an approved Volunteer account.
2. Open **Missions → Active → Open mission** for a mission assigned to that account.
3. Scroll within the existing sheet to **Preparation**, below the mission progress
   and Navigate controls and above communication. Reviewed entries show their reason,
   confirmation requirement and MYT timestamps. The section rechecks while open.
4. Open **Missions → Completed → Open mission** to see **Preparation record**.
5. For the Admin side, open **SOS Queue → the same request → AI case assessment**.
   When a valid local assessment exists, **Confirm resource review** is the separate
   action that releases its suggestions to the assigned Volunteer. SOS approval alone
   does not release recommendations. Do not exercise this on hosted data under this
   increment's local-only approval.
6. If the configured backend has no AI migration, no generated assessment or no
   explicit review, expect unavailable/no-reviewed-guidance rather than invented
   entries. The reviewed display was verified with controlled synthetic responses
   and actual local SQL role checks; a live generated two-account acceptance remains
   separate.

Re-run controlled frontend checks from the repository root:

```powershell
./scripts/test-user-web.ps1 -TestFiles @(
  'src/features/mission-resources',
  'src/pages/volunteer/MissionPreparation.test.tsx',
  'src/pages/volunteer/LiveMissions.test.tsx',
  'src/features/rescue-communication/conversationData.test.ts'
) -OutputDirectory 'docs/reports/evidence/preparation-recheck'
```

No OpenAI/provider calls, hosted mutations, migration deployment, push or recurring
schedule were performed. Physical-phone acceptance and real Admin→Volunteer resource
delivery remain pending. The feature uses the existing local-only AI RPC; it does
not bypass the requirement for an actual Admin-reviewed result.
