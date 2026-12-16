# Local flood risk and forecast notification implementation — 16 December 2026

## Result and deployment boundary

Implemented and verified locally on `codex/flood-risk-forecast`, in `C:/Users/chloe/.codex/worktrees/flood-risk-forecast/RescuFlow`. No merge, push, deployment, hosted migration, saved source observation, real push transport, paid AI call or new collection schedule was performed. Original checkout/unrelated route work was preserved.

Completed local parts:

1. Subang-only explicit gauge membership: rainfall USJ1,27877,27395; water27877. Puchong Drop and IOI Puchong Jaya explicitly excluded. No broad Petaling/MBSJ/radius approximation.
2. Added previously omitted USJ1(F2) water gauge to both catalogues. External gauge ID remains null, UI shows verified history key; actual observations/thresholds arrive through normal manual capture. Catalogue integrity remains enforced for68water gauges.
3. Home chooses highest eligible recent Subang rainfall, with proper zero/missing/future/stale/conflicting/latest-version handling; water uses representative USJ gauge, never raw maximum across datums. Other towns retain previous measurement selection and have unavailable new risk until reviewed.
4. Shared Home risk card above Quick access, consistent20px radius/16px padding, four labelled colours, actual trigger distance and exact station Map link. Same component in Alerts so current risk does not require OS push permission. No station/source names on primary card.
5. Single canonical trusted SQL calculation exposed by read-only public-safe `get_local_flood_risk`. Private coverage/state/audit and service-only commands. The actual SQL result is accepted by the real Home parser in integration tests.
6. Risk/forecast events persisted through existing notification outbox, per-town/device/role guards, repeat suppression, escalation and current-payload recheck. Risk/forecast in Warnings; rescue chat remains Updates. Citizen/Volunteer routes are preserved. Worker accepts the new kinds only on fixed Alerts paths.
7. Existing forecast cache writes generate >=80% upcoming-rain events for qualifying next-two-hour windows, grouped/episode-deduplicated. Notifications show probability and MYT window; cross-midnight sender includes dates. Existing refresh paths reused; no new schedules activated.

Risk rules: relevant river Danger => High; rainfall Danger plus river Warning => High; river Warning/rainfall Warning or Danger/applicable heavy-weather warning => Moderate; complete fresh normal coverage => Low; insufficient evidence => Unavailable. Explicit applicable flood-warning category is supported; generic rain chance alone does not imply High flood risk. The existing app rainfall bands are >=11mm/hour Warning and >30 Danger; these are screening thresholds, not a validated flood forecast. Dynamic distance is from selected town centre to the highest-severity triggering gauge, never inundation radius or user GPS.

## Focused local commits

- `db14a97` — scoped coverage, shared contract and verified USJ catalogue entry.
- `d02bd31` — Subang maximum rainfall/representative water selection and manual catalogue checks.
- `8210651` — validated Home risk source/card and controlled preview.
- `dea5532` — canonical SQL, risk/forecast queueing, trusted payload recheck and integration regressions.
- `b53b918` — notification UI/filters, per-role routes and service-worker handling.

## Actual verification

- Coverage contract test1 passed; water loader8 passed; source collection/preparation validation25 passed. Source metadata was inspected manually; source reads did not publish/save observations.
- Manual collection/server parser20 tests passed without remote collection.
- Risk/card + original Citizen/common Home integration29 tests passed.
- Shared notifications + official warning UI + risk suites51 tests passed. Includes warning/update separation, wrong-town exclusion, disabled banners and role-safe links. Final standalone risk parser12 passed.
- Sender/real Edge entrypoint/worker31 tests passed with offline transports. Payload recheck rejects metadata changed after claim; no transport sent.
- `node supabase/tests/local-flood-risk-local.mjs` passed disposable PostgreSQL integration. Covers exact membership, maximumrain, thresholds, partial evidence, dynamicdistance, cooldown, recoveryquiet, duplicatepublication, warnings, malformed caches, seconddevice/townswitchback, stale/recovered queuedjobs, private grants/RLS and actual anon publicread. Actual SQL outbox jobs pass the production sender validator.
- Controlled Admin Firebase verifier/lookup was injected locally; real handler import -> preview -> trusted stage/publish -> risk RPC -> actual Home parser passed. Repeated command produced no additional risk events. This is not a signed-in hosted browser acceptance claim.
- All synthetic SQL records rolled back and disposable DB closed; no hosted test records remain because none were created.
- Both user-web and admin-web production TypeScript/Vite builds passed. User lint exited0 with existing/component-export/effect warnings and an intentional control-character-regex warning; not warning-free. Bundle-size/dynamic-import warnings remain.
- Build retained the previous bundled water snapshot because its saved generation predates the expanded catalogue; no new source collection ran. The new USJ reading stays unavailable until an appropriate Admin capture/import supplies it.

## Browser/phone-width evidence

Controlled Chrome preview at375x812 touch/reduced-motion showed the real risk component above Quick access, both left/right edges19.98/355.02px,20pxradius, document375px wide without horizontal overflow. Actual distance3.2km and Map recordjps-27877 were displayed.

At320px and200% root font size all four levels displayed correct text/colour with320px document width. Existing automated tests cover keyboard focus, Volunteer Map target, loading/failure/expiry and town switching.

Citizen/Volunteer notification previews at375px displayed risk and forecast text; Citizen target `/alerts`, Volunteer `/volunteer/alerts`. Risk preview document width375px with no overflow. These previews simulate in-app events, not Windows/iOS OS pushes.

Normal Guest Home at375px also showed the risk card in the correct position (risk top375.32px, Quick access top472.46px) with no overflow. Because no new hosted RPC/migration was deployed, normal Home correctly showed Risk unavailable rather than a fabricated working live risk.

## Try locally

- Actual isolated app: http://127.0.0.1:5188/
- Controlled card levels: http://127.0.0.1:5188/dev/preview/flood-risk
- Citizen alert preview: http://127.0.0.1:5188/dev/preview/notifications?role=citizen
- Volunteer alert preview: http://127.0.0.1:5188/dev/preview/notifications?role=volunteer

Development preview header labels fixtures; production excludes development routes. No fixtures are presented as real readings.

## Remaining, intentionally not executed

- Separate approval is needed to activate exact pending migration prerequisites, `202612160002_local_flood_risk.sql`, matching sender and Firebase site. Audit hosted history first; never apply unrelated pending migrations.
- After deployment, capture the verified USJ station through the normal Admin flow; unknown values are not replaced with hand-entered/freshened observations.
- Verify hosted normal routes, actual Windows/iOS PWA push and existing closed-app forecast refresh coverage. Browser consent and saved selected-town preferences are required for push; current risk/forecast remains viewable in the app.
- No continuous GPS, forecast flood arrival time, full citywide sensor coverage or guarantee of OS delivery timing is claimed.
