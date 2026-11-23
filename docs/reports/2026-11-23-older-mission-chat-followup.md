# Older mission and chat follow-up — 23 November 2026

## Completed local fix

Commit `36c3669` loads a selected Volunteer mission through the existing targeted RPC, independently of the latest 100 list rows. Selection/revision matching and aborted-request guards prevent late or unrelated detail exposure. A denied targeted lookup does not fall back to the list. Detail loading uses its own pending state. No schema changes or deployment.

Verification: regression reproduced before the fix; final lead run passed 11/11 tests. TypeScript/build passed; lint passed with three existing warnings outside this feature. See `evidence/2026-11-23-followup/older-lookup-lead/` and the RED/GREEN evidence.

Where to check: Volunteer Map → Cases → your assigned case → Open mission. An older authorized reference also opens at `/volunteer/missions?tab=active&case=<reference>`. Navigate must use that mission's saved location; progress and Message remain in the same sheet.

## Controlled flow checks

Local rollback-only SQL suites `citizen_sos_review`, `citizen_sos_missions`, `citizen_sos_progress`, and `sos_communication` all passed on this run. These test review authorization, atomic ownership, permitted progress and Citizen projection, private conversations, idempotency, and completion restrictions. Synthetic fixtures rolled back.

The first combined frontend run passed 36/37 tests; the first chat interaction test exceeded its 5-second timeout. This is retained as a failure, not silently replaced by a passing claim. The isolated rerun subsequently passed all seven chat UI tests (including the same interaction in 2.3 seconds). This does not establish the cause of the combined-run timeout; no timeout increase or app code change was made. The unchanged combined rerun passed 37/37 tests across six files; see `evidence/2026-11-23-followup/flow-recheck/`. Independent read-only review of `36c3669` found no actionable issue.

Automatic update checks also passed 11/11 tests across Track, shared rescue events and navigation counts. They cover each mission stage, foreground refresh/reconnect, identity clearing and updates while Track is absent. These are controlled tests, not proof of hosted browser delivery.

## Live acceptance — not completed

Fresh normal Chrome tabs successfully loaded Citizen Track, approved Volunteer Home and Admin SOS Queue. A request-only synthetic contact and clearly labelled TEST ONLY SOS draft were prepared using public Klang town-centre coordinates 3.0392164, 101.4418818. Review action stalled; submission was not attempted/confirmed. No new hosted reference, approval, acceptance, progress update or message was confirmed. Existing requests were not used for test messages or mutations.

The stale extension tab first failed its focus command. A later native accessibility action expired after a prolonged connection stall. Subsequent extension requests timed out/unavailable; two native Chrome permission reviews timed out. Their cause is not proven to be an app defect or Windows sleep.

A newly available Chrome DevTools connection can load the app, but uses a separate unsigned-in browser. Citizen, Volunteer and Admin tabs are prepared there; owner sign-in is required before genuine two-account acceptance can continue. Do not use development preview, impersonation or new role grants as a substitute.

## Remaining live steps

1. Citizen: submit one clearly labelled TEST ONLY SOS, retain its reference.
2. Admin: review and approve only that reference.
3. Volunteer: open and accept the case; check own pin, bounded sheet, and Navigate's exact saved destination.
4. Citizen Track ↔ Volunteer Missions: exchange labelled messages both directions and reopen to verify persistence; verify no duplicate on retry.
5. Volunteer: En route → Assistance in progress → Completed; Citizen Track must change automatically without refresh.
6. Completed conversation: read-only, no send/call action. Check Alerts separately for confirmed status events.
7. Record hosted TEST ONLY reference and messages left behind. Real-phone behavior and a fresh full-project regression remain separate acceptance work.

No push or additional deployment performed.
