# Klang flood-risk extension — local implementation

Scope: Klang only; Subang coverage/rules retained. No push, deployment, paid AI,
monitoring publication or hosted data change performed.

## Coverage
Uses the existing approved catalogue entries whose JPS district is Klang:
22 rainfall histories and eight water gauges. Exact IDs are pinned in
supabase/functions/_shared/localRiskCoverage.json and migration202612190004.
Representative Home water gauge: Sg. Klang di Bandar Klang (3014080_).
Rainfall Home value is the highest eligible fresh Klang rainfall reading.
All risk gauges are assessed against their own Warning/Danger thresholds;
raw water heights from different station datums are never compared as risk.
This is a district monitoring indicator, not a catchment/flood-extent prediction.
Some catalogue stations share physical coordinates/historical identifiers; Low
remains conservative and requires complete fresh configured coverage.

Catalogue source URLs are retained per station in the existing JSON catalogues.
Direct JPS graph pages could not be reopened through the web tool during this
increment; no new source collection or independent current-data recertification
is claimed. Membership tests check exact catalogue identities and district labels.

## Unchanged behavior
Existing risk thresholds, official-warning matching, 30-minute freshness,
Subang exclusion, notification episodes/cooldowns and consent/role gates remain.
Distances are computed from Klang town centre to actual triggering stations,
explicitly labelled as such; no fixed10km or live-device distance is invented.
Warning-only risk has no fabricated station distance. Existing sender/UI need
no new service or AI processing to support Klang.

## Verification
- Both web production builds passed.
- Catalogue membership tests passed for Subang and Klang.
- Focused Home/risk UI tests cover Klang representative water, maximum rain,
  cross-area exclusion, stale input, risk text/distance and gauge Map destination.
- Disposable PGlite test applies actual coverage migration using the renamed
  catalogue column, then exercises unchanged existing risk routines: Low,
  Moderate, High, missing/stale readings, per-gauge datums, Subang isolation,
  applicable/wrong-district/stale warnings, exact station distance, repeated
  publication deduplication, correct device targeting and production Home parser
  and push formatter. No transport call is made.
- This focused harness restores the legacy catalogue column spelling after
  testing coverage insertion to run historical risk routines; it is not a
  complete replay of every current hosted migration or physical-device test.

## Later activation (not authorised here)
Audit current migration history to confirm190004 is still free, apply only the
coverage migration, and deploy the matching frontend mapping. Real notifications
require normal Admin publication or applicable forecast/warning refresh and fresh
source evidence. Physical-phone delivery remains a separate acceptance check.

## Hosted activation
Merged current main and pushed52dac61. Applied only202612190004, verified exact
stored migration source and unchanged prior history. Deployed Firebase Hosting
only; no sender/AI function changes. Both production builds and main CI passed
(https://github.com/chlocho11/RescuFlow/actions/runs/50483686956).
Rollback-only hosted fixture verified High risk,0.7–0.9km Bandar Klang trigger
distance, one correctly selected Klang device, notification body and repeated
refresh deduplication. All synthetic records/observation changes rolled back;
no real push was sent. Hosted375px Guest selected Klang through normal search;
risk RPC returned200 and Home displayed Risk unavailable, no overflow,16px nav
bottom padding. Current live High-risk/physical-phone push receipt not claimed.
User/Admin assets, worker and PWA manifest matched the assembled build.
