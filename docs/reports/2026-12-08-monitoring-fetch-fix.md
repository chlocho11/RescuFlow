# Hosted monitoring fetch fixes — 8 December 2026

Owner requested every source fetch work and removal of the capture/schedule caption. Worked in isolated approved branch; original dirty checkout preserved.

## Fixed and deployed

- Removed “Manual capture only · No scheduled collection” from the Admin controls. Capture is still explicitly manual; no recurring government collection was added.
- Found JPS rejects Deno default request identity with HTTP403. A same-station local comparison returned403 for Deno/2.1.4 and200 valid official JSON for an honest RescuFlow identity. Added `User-Agent: RescuFlow/1.0 (manual flood monitoring)` and explicit Accept. No browser spoofing, proxy, disabled TLS validation, third-party source replacement or fabricated data.
- Actual signed-in hosted Admin water collection then saved a private draft with67 available/67 stations, zero unavailable. Hosted rainfall collection saved296 available/306,10 unavailable, zero retained. These are real source observations, not fixtures; missing observations remain missing. Normal UI showed both unpublished previews and actual dates/statuses.
- Server60s UID-wide capture safeguard remains.429 supplies bounded Retry-After metadata; UI disables Refresh and Import with a countdown across dataset switches, then re-enables. Try again on source failure now retries capture instead of merely reloading workspace data. Publish is independent of this capture wait. Reloading or another device can still encounter the authoritative server cooldown; it is displayed as a wait, not a connection failure.
- Safe failure categories distinguish HTTP/TLS/timeout/source format without exposing raw source/database internals. Prior publications are preserved on failure.
- PPS per-request budget increased8→20s, retaining45s overall bound, response limits, complete-region reconciliation and no automatic retry. Mock-time regression reproduces legitimate9s responses failing before the fix and completing afterward.

## Remaining concrete blocker

**PPS hosted source fetching still times out.** Actual authenticated hosted attempts before and after the timeout change returned source TIMEOUT and did not stage a draft. Current runtime response header confirms Singapore ap-southeast-1 (matching the Supabase regional invocation documentation). A manual local collector passed both regions, showing zero currently open PPS; a subsequent same-header Selangor landing check returned200 in680ms and parsed normally. Local reachability does not establish hosted reachability. Existing13 bundled PPS entries remain dated fallback data; they were not republished or relabelled as current. Next decision is an approved alternate trusted collection route or operator JSON import; no new service, recurring schedule or TLS bypass has been introduced.

## Verification and state

-27 source/boundary tests passed before timeout fix; final suite28/28 passed including slower-cloud regression, unchanged overall deadline, authentication, identity/time validation, partial preservation and safe failures.
-9 focused Admin/client checks passed, including countdown, disabled cross-tab capture/import, recovery and retry command behavior. Initial test run from repository root lacked the Vite browser test configuration; corrected user-web run was used for acceptance.
-Admin TypeScript/Vite build passed, existing bundle-size warnings remain. Firebase Hosting deployed updated Admin assets; User build/worker unchanged. Live Hosting verification passed exact HTML/assets, root worker scope/hash/no-store and manifest/icons. Signed-in hosted caption removal, all-water and rainfall preview, and countdown verified through normal controls.
-Private water and rainfall drafts were created for the signed-in reviewer. No draft was published; no monitoring notification, test SOS or paid AI call sent. No migration or credential change made.
-Commits pushed: `fe508ce` request identity/cooldown metadata; `f8bf5e3` Admin countdown/caption removal; `600f6f4` bounded PPS timeout and source diagnostics. New monitoring-admin deployment active; existing sender/schedules preserved.

[Try Admin Monitoring](https://rescuflow.web.app/admin/monitoring). Water/Rainfall → inspect captured preview → explicit Publish preview only when the owner wants to share observations and queue eligible nearby alerts. PPS remains an external hosted connectivity limitation, not a completed source path.
