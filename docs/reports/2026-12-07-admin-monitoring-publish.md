# Admin monitoring publication — 7 December 2026

## Implemented and pushed

Branch: `codex/admin-monitoring-publish`. Original checkout and its unrelated edits preserved in place. No hosted writes, government collection, notification send or paid AI call performed for this increment.

- Admin Monitoring data: manual capture or JSON import, all 67 water/306 rainfall stations, PPS, district/search filters, preview versus published revision, explicit confirmation, source dates, retained/missing/stale states, bounded loading and retry. Imports never claim a complete PPS list.
- Server Edge boundary verifies Firebase identity, current reviewer and live disabled/revoked status before capture/publication. Publication is service-only, transactional, draft-owned, expiring, base-revision guarded and idempotent. Capture has a 60-second per-Admin cooldown, fixed source hosts and bounded deadlines; no recurring government retrieval.
- Supabase public-safe published snapshots feed Guest/Citizen/Volunteer Home and Map. Foreground checks every 30 seconds read Supabase version metadata only, and download changed revisions before signalling reload. Failed payload downloads retry; prior confirmed observations retain their real dates. Pull/icon refresh reload shared publications, never government sources.
- Water/rain Warning and Danger plus PPS open/closure and 50/80/100 capacity transitions queue nearby notifications atomically with publication. Repeated bands stay quiet; valid decreases rearm later crossings. Unknown capacity is not zero. Closure inference requires a verified complete, fresh official listing. Stale observations never create current alerts.
- Browser/in-app PPS support, semantic icons, public station name and bounded distance explicitly measured from the selected town centre (not a live GPS claim). Per-device selected-town filtering and role-safe Alerts routing preserved.

## Actual verification

- Isolated database harness: existing app-notification and monitoring suites, new publication/PPS suites, actual source preparation to SQL staging; all passed. Combined imported Water Warning→Danger and PPS 80→100 publication → anonymous revision/read → outbox claim → real sender-payload builder passed. Duplicate publication and claims stayed quiet; far-town device excluded; disabled identity/current-reviewer checks blocked. All fixtures/audit rolled back. This used injected identity verification and local PostgreSQL, not hosted JWT acceptance or external push transport.
- Source boundary: 25 Node checks passed, including bounded collectors, source/import validation, account/reviewer checks and partial failures. Deno runtime unavailable; entry transpilation/offline checks do not establish hosted Edge acceptance.
- Sender appPush suite: 15 passed, including the full 200-character PPS name contract, warning/danger distance, invalid metadata, eligibility recheck and no transport retry. Existing worker/parser regression suite: 54 passed earlier in this increment.
- Focused isolated frontend run: 6 files / 33 tests passed (public reader, version-hook retry, Admin client, Admin preview/publication/error/account change, shared refresh and Map). A no-isolation run exposed cross-file mock leakage; final isolated run passed. Initial restricted-shell builds could not create worktree dist; rerun with authorised worktree filesystem access passed both User/Admin TypeScript+Vite production builds. Existing chunk-size/dynamic-import warnings remain.
- Browser: controlled development entry capture → preview → explicit dialog with Cancel initial focus → Enter confirmation → published revision; PPS 40/80/100; failed capture retains previous preview. Global Admin button rule had overridden 44px targets; corrected and browser-read dimensions confirmed 44px. Dedicated 390px iframe document (370px content with desktop scrollbar) had no list horizontal overflow; dialog was 358px and contained. This is a synthetic source-injected browser preview, not signed-in hosted publication. Browser screenshot capture timed out; no screenshot or physical-phone delivery claim. Reduced-motion CSS removes button transition/spinner animation; real-device reduced-motion acceptance remains pending. Final mechanical design detector returned no findings.

## Commits

- `4e69fe2` plan and owner thresholds
- `312a05e` atomic publication and PPS alert database
- `df9dfc4` station-distance/PPS notification payloads and UI
- `b6af48d` trusted manual capture/import Edge service
- `1d32a66` combined publication-to-sender acceptance and long PPS names
- `359537e` shared published readings and refresh
- `98fd9b9` Admin review/publish interface and phone preview

All above pushed to the feature branch. No merge into the original dirty checkout.

## Try locally

[Phone-sized controlled Admin preview](http://127.0.0.1:5184/admin/dev/monitoring): Refresh from source → inspect Preview → Publish preview → Confirm publish. The preview uses explicitly labelled synthetic readings and an in-memory source; it does not contact government services, save records or send notifications. The normal protected entry is `/admin/monitoring`, but hosted schema/function activation below is required before it can publish.

## Pending separate hosted approval

Apply only `202612070003_monitoring_publish.sql`; deploy new `monitoring-admin` and updated `citizen-push`; publish User/Admin/worker build to existing Firebase Hosting. Preserve existing notification schedule/credentials; create no government collection schedule. Then verify real signed-in Admin capture/import and publication, two client views receiving the same revision, and permitted actual Windows/iPhone delivery. Hosted source reachability and Edge deadlines remain to be proven. No paid AI involvement.
