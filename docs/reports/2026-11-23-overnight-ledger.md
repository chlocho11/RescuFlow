# Approved overnight run — 23 November 2026, ending 05:00 MYT

Owner approved the chat-and-rescue stabilization plan at approximately01:55MYT.
Only chat migration202611220001 and labelled TESTONLY records are authorised
hosted mutations. No push, frontend/Edge deployment, other migration, real case
changes or actual phone calls. Existing unrelated edits remain untouched.

## Schedule and completion criteria

| Window MYT | Task | Acceptance |
| --- | --- | --- |
|01:55–02:15|Chat preflight/migration|Fresh local SQL review/tests; only chat migration applied+recorded hosted; map retained|
|02:15–03:05|Two-account communication|Bothparticipants exchange persisted messages, updates automatic, reopen retains history|
|03:05–03:40|Privacy/failure/retry|Outsiders denied; no duplicate retry; text retained; completed readonly|
|03:40–04:10|One labelled rescue journey|SOS→review→accept→progress→complete; Track/Alertsautomatic, ownpin and Navigate checked|
|04:10–04:45|Regression/repair|Fullsuite, builds/lint, localSQL and interface regression; recoverable failures fixed|
|04:45–05:00|Report/commits|Evidence, blockers, testrecords left behind, viewing guide; verifiedlocalcommits only|

Lead owns hosted operations, shared integration files, browser tests, docs/commits.
Backend agent owns chat SQL tests and local concurrency fixture only; migration
changes require lead coordination. Frontend agent owns rescue-communication/*
and commonChat only. Reviewer is read-only for the integrated rescue flow.

## Baseline / rulings

- Baseline05f467a; existing unrelated firebase.ts newline edit, .vscode/,
  adminReviewerPage.tsx and sign-in Word document are preserved.
- Shared workspace allowed by AGENTS; exclusive file ownership avoids overlap.
- Hosted read-only preflight: mapexists=true, chatexists=false, chatrecorded=false.
- Docker29.9.3 and Deno2.9.6 available; existing Supabase CLI access works.
- Browser account availability is not assumed. No password requests or fabricated
  real profiles; absent sessions block live acceptance only, not independent tests.
- Ruling: do not modify real SOS/assignments to manufacture own-pin/chat evidence.
  Only clearly labelled test records and identified test-account participants.
- Ruling: keep the final report window even if access blocks a live check; never
  replace actual multi-account evidence with SQL impersonation and call it browser.

## Progress

- [x] Approved plan recorded, ownership assigned.
- [x] Fresh SQL review/local rollback suite; no production blocker found.
- [x] Hosted chat migration/history verified.
- [ ] Browser test sessions identified.
- [ ] Two-account chat and failure/security acceptance.
- [ ] Labelled full rescue flow.
- [ ] Full regression/build/lint and final review.
- [x] Partial report and verified commits; report late after browser tool stall.

## Closing result

Browser tool returned after deadline; first clock check05:08MYT. No new implementation after that. Chat migration and local security/concurrency work complete; two-account browser, full labelled flow and full regression incomplete. Closing verification13tests/build/lint passed. Commits3f4b77c andb267ff6. Known older-mission100-row lookup P2 not fixed. See2026-11-23-0500-report.md. No hosted test records/messages created; local fixtures cleaned. No push or other deployment.
