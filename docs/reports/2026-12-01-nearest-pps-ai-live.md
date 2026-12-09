# Nearest PPS — one live AI call, 1 December 2026

Owner approved connecting the existing OpenAI setup and exactly one live call, maximum USD0.03 before tax, no retries. The card was changed from nearby/three options to one nearest PPS.

## Actual result

- Model: `gpt-5.4-mini-2026-03-17`, using the existing server-only OpenAI key. Existing SOS allowance and deployment were not changed.
- Provider attempts: **1**; input **233** tokens, output **32** tokens, total **265**.
- Confirmed settled cost: **USD0.00031875 before tax**. The separate durable ledger has max_calls=1 and available=false. No paid retries.
- Time: 1 December 2026, **23:02 MYT**.
- Selected Home town: Subang Jaya. The app calculated the nearest PPS from the full supported JKM listing: **BALAI RAYA KOA BUKIT TADOM**, **26.6 km** straight-line estimate. Reported occupancy was **172%** in the source snapshot, updated **18:52 MYT**.
- Actual structured model output: `{"reasons":[{"id":"jkm-SEL-8332","reason_codes":["nearest","at_capacity"]}]}`.
- After validation, the application rendered: **“Nearest listed PPS. Reported at capacity; confirm arrangements before travelling.”** This wording is a canonical rendering of the real model-selected codes, not an invented free-form quotation from the model.
- Pass: exact PPS identity; both required supported codes; no unsupported route/bed/acceptance claim; one nearest card; cost below cap.

## Connection and controls

- Normal local flow: Home → local PPS API → private authenticated FastAPI on loopback port8766 → budgeted provider transport → validated codes → card.
- The model received public PPS ID, rank and occupancy only. Exact GPS and triangulatable distances were excluded.
- Trial accepts only the pinned public input and has a separate 2-hour service credential plus persistent one-call ledger. Credentials and private receipts are ignored and explicitly blocked by Vite file serving (403 verified). No secret was printed or placed in browser configuration.
- Validated public results persist in the ignored PPS explanation cache. Identical inputs can display again after reload/server restart with no provider attempt. Different inputs or an exhausted allowance fall back to factual rules; additional live calls require a new approval.
- No GCP/Supabase deployment, hosted SOS change, recurring retrieval or unlimited API activation.

## Verification

- Six Node tests passed, including nearest-only selection, grounded explanations, default-disabled activation, deduplication and durable cache reuse without inference.
- Eighteen Python PPS/service/budget checks passed offline before activation. Three card tests and the production bundle passed. Node configuration type check passed.
- Chrome at 375x812: actual model-backed card rendered below warnings with exactly one PPS, both controls, View on map and Navigate. Reload retained the actual AI result; ledger attempts remained one. This is emulation, not real-phone GPS acceptance.

Try http://127.0.0.1:5173/ and scroll below Weather warnings. The recorded result matches the Subang Jaya nearest PPS and its unchanged source inputs. Changing the source or selecting another nearest PPS does not authorise another paid call.
