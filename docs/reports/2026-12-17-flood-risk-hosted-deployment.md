# Flood-risk hosted activation — 17 December 2026 MYT

## Approved scope and deployed targets

Owner approved required migrations, sender and Firebase update, then explicitly chose to leave the Admin collector unchanged and test with verified source JSON. No paid AI/provider call, SOS submission, recurring government collection, credential change, shared-service disablement or Git push occurred.

Applied only:
- `202612090001_monitoring_alert_grouping.sql`, sourceSHA256 `180bc6f77d44997c254b879154005e564b94d992d0474ad500ce49b4f7190c0c`.
- `202612160002_local_flood_risk.sql`, sourceSHA256 `6e2c0e415e01ec49b9e8857bf6a6c2d8b5f993129d146eefd1e6a803ec35a847`.

The exact committed source was checked before execution and read back from migration history after each transaction. Existing prerequisites were already present; history comparison proved only these2versions added and unrelated entries preserved. `202612160001_route_to_submitted_sos.sql` remains unapplied. No `db push` was used.

Deployed only Edge sender `citizen-push` and Firebase Hosting project `rescuflow`, site https://rescuflow.web.app. `monitoring-admin`, forecast functions, AI worker and other functions were not deployed.

Newer main commits were integrated in the isolated release branch before the build to preserve other application work. Six conflicts were verified as equivalent runtime code against the merge base (formatting/comments/parentheses only) before retaining feature changes; newer route/status features outside those conflicts were preserved. Merge commit `cce2108`. Exact migration helper `e61ac04` has a default read-only audit and explicit activation flag.

## Verification before activation

- Disposable database full risk/forecast integration passed, including controlled Admin import/publish to real Home parser, actual SQL outbox to production sender formatter, permissions and claimed-payload recheck.
- Offline sender/worker31 tests passed.
- After integrating main, focused Home risk/shared notifications/measurement loader51 tests passed; both user/admin TypeScript/Vite builds passed. Bundle/dynamic-import warnings remain.

## Hosted asset/runtime verification

`verify-notification-hosting.cjs` passed after one transient read-only fetch transport failure: `/`, `/settings`, `/admin/sos` exactly match assembled release, hashed assets immutable, worker root scope/no-store correct, manifest/icons verified. WorkerSHA256 `ef0d3c72de91ba2069de2f15a4e2326410e1a652710ad20d00fb978d29da0614`.

Runtime metadata confirmed existing minute sender schedule active, shared sender enabled, anonymous notification tables/feed denied with401. These are configuration/access checks, not positive physical-device delivery evidence.

## Actual signed-in Admin publication

The owner signed in to Chrome hosted Admin at `/admin/monitoring`. Real source readings were obtained in bounded manual verification reads using the existing source parsers; no values/timestamps were fabricated or reset.

Initial verified source snapshots:
- USJwater chart27877:11.6m, observed17Dec00:00MYT; source thresholdsAlert12/Warning13/Danger13.5m.
- Rainfall: SS17(F2)0mm observed00:00MYT; USJ1 0mm observed16Dec23:45MYT; USJ1(F2)0mm observed00:00MYT.

Rainfall JSON was imported through the normal hosted Admin UI, previewed and confirmed. Published revision6 at17Dec00:16:03MYT, zero notifications queued.

Water JSON normal UI import correctly rejected the newUSJ station because the explicitly unchanged `monitoring-admin` function bundles the old67-gauge import catalogue as well as its collector catalogue. This is a remaining limitation, not a successful normal-UI import claim.

To complete the authorised verified-source publication test without deploying that function, the exact reviewed68-gauge source validator prepared the genuine JSON locally, retained prior67observations with their original dates, and invoked existing trusted `stage_monitoring_snapshot` for the signed-in reviewer. No raw table write or fabricated observation was used. Unpublished water draft `6dfdab54-49f2-42e3-9f01-fcb95651e711`, base revision5, was reviewed and published through that Admin's actual hosted confirmation dialog. Water revision6 confirmed at00:17:29MYT, zero notifications queued. The old loaded Admin UI still counted67catalogue rows; the persisted payload includes the newUSJ reading and newly deployed page catalogue has68.

Actual public RPC after publication returned water11.6 fromjps-27877, rainfall0 fromjps-rain-SEL-27395, water coverage true, rainfall coverage false, level unavailable. USJ1 rainfall had passed the30minute freshness boundary. A single additional manual source check at00:19MYT confirmed it still reported23:45; no invented replacement or repeated polling was used. That additional file was not published.

The two confirmed source publications and normal audit history remain, intentionally: these are genuine observations, not synthetic test data. Temporary sourceJSON files were written under the OS temporary directory. No hosted synthetic SOS/forecast/hazard/device records were created.

## Notification outcome and phone-width result

Hosted query confirmed zero new Subang `flood_risk` events after midnight and saved risk unavailable. No Warning/Danger was warranted or forced. This verifies publication, correct risk availability and no false alert; it does not establish positive browser/phone push transport receipt.

Chrome hosted Home at375x812 touch/reduced motion displayed Subang Jaya, rainfall0.0mm, water11.60m, Risk unavailable above Quick access, document width375px with no overflow. Station/source text remains visually hidden on the primary readings while accessible detail is retained. A screenshot was shown in chat. This is phone-width browser verification, not physical iPhone acceptance.

Open https://rescuflow.web.app on the installed iPhone web app and refresh/reopen to load the new release. Select Subang Jaya. Measurements continue to follow actual freshness; later expired readings may show unavailable, which must not be advertised as a live risk prediction.

## Remaining limitations / next authorisation

- Admin source collection remains the67-gauge version by explicit owner choice. Normal UI import of USJwater also needs the catalogue/validator update in that same existing function before users can repeat that import unassisted. No such deployment was made.
- Freshness/complete area coverage is required for Low. Current stale USJ1rainfall prevents Low; source readings were not relabelled fresh to obtain a demo result.
- Positive Warning/Danger push delivery on Windows/iPhone remains unverified because actual readings did not trigger either condition. Local controlled cases cover those branches; a later legitimate trigger or separately isolated labelled transport test is needed for physical-device proof.
- No actual iPhone was controlled or receipt claimed; user can view the HTTPS site immediately.
