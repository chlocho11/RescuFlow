# Grouped monitoring notifications — 9 December 2026

Implemented locally and pushed on `codex/admin-monitoring-publish`; production activation pending explicit approval.

## Rules

- Nearby means within 10 km of the selected town centre; distance is approximate, not device GPS distance.
- Water/rain observations must be no more than 30 minutes old. Publishing does not reset observation time.
- One summary per recipient, area and monitoring type per publication; upward transitions only. Identical publications and recovery do not push.
- Warning push cooldown is 60 minutes per recipient/area/type. New Danger escalations bypass it. Unchanged Danger remains quiet.
- PPS 50% stays in the app feed, 80% is grouped Warning, 100% immediate Danger. Open/close changes group once; repeated capacity bands stay quiet.
- Signed-in banners/unread use server groups only. Guest water/rain banners group locally. Station details remain available.
- Queued groups are checked again before delivery; all counted members must still match current episodes, severity, freshness and proximity. Quiet groups cannot cancel pending urgent groups.
- Existing chat, rescue and official weather sender paths remain separate.

## Verification

- Local PGlite harness passed legacy app/monitoring/publication suites, combined prepare/publish/outbox/sender contracts and new grouping SQL assertions. Includes first-publication grouping, unchanged publication, escalation, cooldown, stale/future/far readings, PPS 50/80/100 and grouped opening/closure.
- Sender tests: 25 passed. No actual push transport or provider spending.
- Monitoring and shared notification UI suites: 41 passed; shared suite rerun after final hook adjustment: 15 passed.
- Shell rescue events and Admin monitoring controls: 7 passed.
- Both production builds passed. User lint exited 0 with existing and notification effect/style warnings; not warning-free. Build bundle-size warnings remain.
- Controlled Chrome at 375 x 812, touch and reduced motion: one grouped water banner, matching feed entry, Alerts link and no horizontal overflow (375px scroll width). This is a synthetic local preview, not a real device push verification.
- Browser preview exposed and fixed a wrong-town banner; regression now verifies selected-town filtering.

## Commits

- `9997300`: database transition grouping and compatible sender.
- `459a803`: monitoring compiler compatibility fixes.
- `9bc9afd`: grouped client display, deduplication and controlled preview.

## Hosting status / remaining

Read-only hosted audit found latest migration `202612070003`. New `202612090001_monitoring_alert_grouping.sql` has NOT been applied. Automatic approval review rejected production schema/sender mutation because this exact deployment requires separate approval. No attempted mutation ran.

Activation needs only that migration, citizen-push deployment and the rebuilt Firebase Hosting site; leave all other migrations/services unchanged. Migration preserves historical events/receipts and cancels undelivered legacy monitoring/PPS bursts. No source capture, scheduled government fetch, paid AI call or synthetic hosted notification was performed.

After activation, verify one legitimate Admin publication and real iPhone/Windows receipt. Old observations correctly produce no push; do not publish synthetic fresh measurements as real readings.

Local preview: http://127.0.0.1:5187/dev/preview/notifications?role=citizen (select Klang for the fixture); Volunteer uses `role=volunteer`. Development-only preview, excluded from production.
