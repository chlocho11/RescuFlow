# Nearby PPS recommendations — 1 December 2026

## Implemented locally

Citizen/Guest Home has a Nearby PPS card below Weather warnings. Its two right-aligned controls locate the user and refresh the JKM snapshot. A previously granted geolocation permission can be reused; otherwise the selected Home town is the labelled fallback. No continuous tracking or persistent GPS storage is added.

All supported active flood PPS in Selangor and Kuala Lumpur are considered. The application calculates straight-line distances and returns the nearest three; it does not ask a model to invent facilities, coordinates, capacity or routes. At-capacity and unknown-occupancy cases have explicit explanations. Public source times remain available under About these suggestions.

### 1. Snapshot refresh

- `scripts/pps-service.mjs` reuses the existing `collectShelters` importer: six public requests across the two approved regions, with existing region/name/ID/map/table/count checks.
- `POST /api/pps/refresh` is a same-origin, loopback-only local server capability. It coalesces requests, has a 15-minute cooldown and a 60-second upstream deadline. No schedule is introduced.
- Successful complete collections publish immutable local generations in ignored `scripts/.pps-snapshots/`. A failure preserves the previous collection; an explicit validated zero-active result is a genuine empty result.
- Canonical `GET /data/jkm-shelters.json` and production builds use the newest validated generation. Home and Map subscribe to the same PPS update event. Production interactive refresh requires its own hosted endpoint and deployment approval.

### 2. AI boundary — implemented and fixture-tested, paid activation pending

`Citizen Home → local POST /api/pps/recommend → verified PPS snapshot → deterministic distances/order → optional trusted FastAPI POST /v1/explain-pps → validated reason codes → readable application wording`.

The browser never calls OpenAI/FastAPI directly. The model sees only public facility IDs, nearest-order ranks and reported occupancy; exact user coordinates, distances that could triangulate a position, names, IC, contact details and SOS messages are not sent. One explanation call can cover the three candidates. Identical concurrent requests share a cached explanation. Failed requests are not automatically retried.

The Pydantic response can select only facts permitted for that candidate: nearest/nearby and lower occupancy/filling/at capacity/unknown. Both Python and the application validate IDs/order/reasons. Unsupported model claims fall back to factual rule-based explanations. The UI shows the AI marker only for a successfully validated model explanation. It currently shows factual rule-based suggestions because the paid feature is disabled.

### Separate activation requirements

No real provider request was made for this increment. SOS budget approval is not reused.

- Private FastAPI retains `AI_SERVICE_TOKEN` and its expiry. PPS uses the existing authenticated/body-size boundary and its own single-request gate, so a PPS explanation does not occupy the SOS analysis gate.
- Start that private service with server-only `AI_PPS_PROVIDER_ENABLED=true` only after a numeric PPS allowance is approved. Set `AI_PPS_BUDGET_ID`, `AI_PPS_BUDGET_USD`, `AI_PPS_BUDGET_MAX_CALLS`, `AI_PPS_BUDGET_EXPIRES_AT`, and a separate persistent `AI_PPS_BUDGET_PATH` with an explicitly initialised ledger. Missing/invalid/exhausted state fails closed. The existing pinned model/budget transport disables paid retries and reserves at most USD0.03 per attempt.
- Start the local Vite process with `PPS_AI_SERVICE_ENABLED=true`, `PPS_AI_SERVICE_URL=http://127.0.0.1:8000`, and server-only `PPS_AI_SERVICE_TOKEN` matching the private service credential. These are process environment settings, not `VITE_*`; do not put secrets in browser configuration. Invalid/non-loopback URLs disable the bridge.
- None of these switches or allowances were activated here. Hosted Cloud Run/Supabase and the existing SOS worker are unchanged.

## Actual verification

- Live JKM snapshot refresh returned four active flood PPS in Selangor and zero in Kuala Lumpur. The final refreshed JKM source timestamp was 1 December 2026, 18:52 MYT; retrieval time remains separate.
- 11 Node checks passed across importer validation, nearest ordering, failure preservation, deduplication/cooldown, invalid/empty sources, provider reason validation and default-disabled AI spending.
- 11 Python checks passed across PPS explanation contracts and the existing private SOS service boundary, using fixtures only. No paid API calls.
- 26 focused React checks passed across the PPS card, Map and JKM loader. Shared Home tests also passed. Vite production bundle and node configuration type check passed. Full application TypeScript reported unrelated work-in-progress errors in `MonitoringAlertsProvider.test.tsx` plus the existing unsupported `exact` option at `src/test/AdminAiRoute.test.tsx:120`; no PPS type errors were reported. Those unrelated files were left untouched.
- Chrome 375x812 touch/reduced-motion checks verified the card below warnings, right-aligned 44px actions, no horizontal overflow, selected-town results, a controlled GPS reorder and View on map navigation. Home and Map refresh controls loaded the shared JKM data. Real-phone GPS permission and live model output remain unverified.

View: http://127.0.0.1:5173/ — scroll below Weather warnings. Location is the crosshair; refresh is the circular arrow. The Map Shelters/PPS refresh icon uses the same snapshot operation.

## Superseding live increment — 1 December 2026, 23:02 MYT

The owner changed the card to **one nearest PPS** and approved one paid call with a USD0.03 ceiling and no retries. It passed for Subang Jaya/JKM8332 using the existing provider key and separate one-call allowance: **USD0.00031875**, 233 input/32 output tokens. The actual model codes were nearest and at_capacity; the rendered card and cached reload were verified at375px. The allowance is exhausted; no additional spending is enabled. See [live result](../docs/reports/2026-12-01-nearest-pps-ai-live.md). Earlier nearest-three and pending-first-call notes above are historical.
