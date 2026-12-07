# Hosted Admin monitoring — 8 December 2026

Owner approved activation with “host it”. Deployed from reviewed branch `codex/admin-monitoring-publish`, implementation `98fd9b9` and report checkpoint `ea02b89`; original checkout/unrelated edits untouched.

- Applied only `202612070003_monitoring_publish`: hosted migration history 27→28. Exact saved source matched committed migration; SHA-256 `d22e92255ddbe1bc088de78741388a4f542864c0a23d935826135488bdc5f1fb`.
- `monitoring-admin` ACTIVE version1 and `citizen-push` ACTIVE version9, both own authentication with gateway verify_jwt=false. Existing secrets/credentials were reused without rotation. Existing citizen-push minute schedule and enabled setting preserved; no government collection schedule added.
- Fresh User/Admin TypeScript+Vite builds passed (existing chunk-size/dynamic-import warnings remain), source-service 25 tests passed. Assembled 75 files; prohibited-path/symlink and provider/private-key pattern checks passed. Firebase `deploy --only hosting --project rescuflow` completed; no legacy Firebase functions/rules/storage deployed.
- HTTPS `/`, `/settings`, `/admin/sos` and `/admin/monitoring` returned200 and matched assembled HTML. Referenced assets loaded; deployed Admin asset contains Monitoring data, Publish preview and monitoring-admin connection. Root push worker exactly matched new build, correct scope/no-store; manifest/icons checked. SPA cache revalidation and immutable hashed assets checked.
- New Edge OPTIONS returned204 and exact allowed origin for both Hosting origins and localhost5174; anonymous collect returned401 without any capture. Public version RPC returned200/empty array; water snapshot null before first publication. Private drafts/audit and notification events/feed returned401 to anonymous requests. Hosted draft RLS true; publish execute false for anon/authenticated, true only service_role. No published snapshots created by deployment.
- Browser automation timed out opening hosted Admin. Therefore signed-in sidebar rendering, source capture from hosted Edge, confirmed publication, and actual notification receipt were not independently verified in this rollout. No synthetic observations or SOS, no publication/notification test send and no paid AI call made. Previous local acceptance remains documented separately and is not hosted acceptance.

## Owner entry and next verification

[Hosted Admin Monitoring data](https://rescuflow.web.app/admin/monitoring): sign in with the existing authorised SOS reviewer. Refresh from source → inspect draft/source dates → Publish preview → Confirm publish. Source/import previews remain private until confirmation. Shared Home/Map refreshes read the published revision. Stale observations retain their dates and do not trigger fresh alerts.

Next actual check: publish a real valid captured snapshot through this signed-in entry, compare user Home/Map, then verify an eligible Warning/Danger/PPS event on the installed phone. No current threshold crossing is fabricated for demonstration. The source must return usable observations; deployment alone does not establish government endpoint availability or fresh threshold crossings.
