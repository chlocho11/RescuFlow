# Approved user-flow fixes execution ledger

Eight fixes approved in chat on22November2026. Local commits only, no push/deploy.

| Step | State | Commit / evidence |
| --- | --- | --- |
| 1 SOS contact | Implemented, reviewed, focused tests/live fallback verified | 67c6336 |
| 2 Home restoration/order | Verified: 26 scroll/origin tests; 15 layout tests; browser Back and 375 px layout | 80b8532 layout; 7489c72 scroll |
| 3 Refresh/last-known nearby | Verified focused tests and live public refresh; dated JPS retained | a92a082 |
| 4 In-app rescue events/badges | Focused shell/provider tests and live stored Alerts/badges verified | 4716374 |
| 5 Direct approved Volunteer login | 43 tests and live approved entry verified | 8f93aa4 |
| 6 Canonical Missions | 26 lead tests, live tabs/sheet/legacy route verified | 9b5bda7 |
| 7 Private assigned communication | 21 focused tests; local SQL verified; hosted/phone pending | 1625c44; migration220001 local only |
| 8 Case-map summaries | 23 focused tests/local SQL; browser unavailable state verified; hosted pending | Local feature commit; migration220002 local only |

## Rulings / baseline

- Current tested baseline fc5d0c6:69files317tests and21collector fixtures passed.
- Sequential feature delivery follows owner request; read-only preparation may
  happen while step1 is implemented. Lead integrates shared files and commits.
- No hosted deployments/migrations/writes under this approval. Backend SQL tests
  should use local runtime; do not substitute privileged hosted transaction tests.
- Manual refresh will not silently re-scrape JPS. Existing data.gov.my public
  warning endpoint returned200 and Access-Control-Allow-Origin:* during read-only
  feasibility check. Reuse its parser, current validity and source attribution.
- Contact data remains unverified phone information; never read IC into SOS.
- Step5 explicitly supersedes prior show-once approval interstitial. Server-side
  approved eligibility remains; acknowledgement is no longer an access condition.

## Step1 evidence

Adapter RED14failed/1passed against old stub; normal-form integration RED2failed/
1passed; loading/failure RED2failed/4passed. Final lead5files29tests passed;
production build/focused lint exit0. Independent review no findings. Added only
adapter, optional contact-status UI and tests. No profile write, IC projection,
schema or deployment. Live account has no saved Citizen contact: fallback/Edit/
fresh-request reset verified without saving Profile/SOS. Nonempty saved-profile
autofill verified through controlled real-form adapter integration; live test with
owner's populated Citizen profile remains distinct/pending. Viewing guide in
2026-11-22-user-flow-fixes-report.md.
