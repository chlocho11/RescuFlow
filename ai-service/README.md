# RescuFlow AI service

**1 December Admin workspace amendment:** Main Case details now shows only the original submitted form values and saved address, with a non-calling contact button. AI cleanup and original message remain separate; extracted facts/citations are retained in evidence details. The neutral Evidence coverage surface keeps the actual available-input percentage, with source choice/dates under Sources. Removed the prominent test/app-data badges and success-state Refresh control. This presentation increment does not alter model output, freshness metadata, priority or hosted processing. [Current layout and verification](../docs/reports/2026-12-01-admin-review-workspace.md).

**1 December saved-data testing:** Local Admin now defaults to a clearly labelled App data test comparison of existing JPS files and the app warning cache. Its percentage measures available inputs, without using freshness as an exclusion for this test. Report-time evidence remains separate and unchanged; source times are retained under Sources. This read-only client comparison does not change hosted AI inputs, priority, saved results or approval. Citizen decision-note suggestions are app-provided editable templates, inserted by Tab/touch and sent only with an explicit decision. [Test behavior and acceptance](../docs/reports/2026-12-01-saved-app-evidence-test.md).

**1 December Admin UI amendment:** Citizen priority and trusted suggested priority/reason now come first, followed by one Case details card, always-visible Evidence coverage, light-green reviewed Volunteer guidance, then cleaned English and expandable original. Removed the duplicate AI Rescue details grid. Limitations and older conflicts remain inside Evidence details. Confirmed map latitude/longitude is the location source. No change to model prompts, extraction, priority rules, hosted activation or provider budget. [Verified layout and boundaries](../docs/reports/2026-12-01-admin-review-simplification.md).

**1 December active deployment:** Cloud Run plus the approved secure Edge forwarder now process saved localhost SOS reports under US$1 before tax / 100 calls through 28 January 2027, no paid retries. One actual Citizen submission produced a saved analysis and passed signed-in Admin approval/reload and Citizen Track. Cost US$0.001074. [Live acceptance](../docs/reports/2026-12-01-cloud-sos-live.md) · [Current setup and controls](CLOUD_RUN_SETUP.md).

**Historical hosted intake checkpoint (superseded by 1 December below):** a separately approved corrected live request passed validation, persistence, signed-in Admin display and approval, costing US$0.000792 before tax for one call. The earlier failure remains preserved. Intake is paused after the allowance and no permanent worker is running. [Actual successful response and acceptance boundaries](../docs/reports/2026-11-30-corrected-live-sos-success.md).

**Historical prepared state, 30 November (superseded):** automatic durable intake, a private saved-SOS worker and the requested Admin assessment layout are implemented and tested locally. The new intake migration is **not hosted or activated**; paid calls remain disabled for this increment. See [flow, setup and activation boundaries](SAVED_SOS_SETUP.md). Existing hosted synthetic cases still use their previously saved controlled results.

This private FastAPI service implements validated SOS assessment using the official
OpenAI Python SDK. PostgreSQL determines suggested rescue priority and Admin confirms the review decision.
No real provider request was made during the 24 November 2026 controlled tests.
Area briefings and provider-quality evaluation remain unimplemented in this slice.

## AI feature scope and Admin design — 29 November 2026

**Build first:** Turn a multilingual, panic-typed SOS and its form selections into one readable case review. One assessment produces a faithful English cleanup and structured facts. Preserve uncertainty, group counts and ambiguous landmarks. Keep the Citizen's original wording available to Admin.

**Agreed target workflow:** Citizen submits once → original SOS and pin are saved → trusted checks gather local flood evidence and show alignment → one AI pass cleans the message and extracts source-backed facts → application rules derive supported urgency signals → the trusted database engine assigns a proposed priority with reasons → Admin reviews the card and approves or rejects the case. Unresolved details stay visible to Admin. The review never sends a clarification question to the Citizen or waits for a reply. If analysis fails, Admin can still review the case. A trusted entrapment selection establishes High. Reports without a supported signal remain unassessed.

### Historical Rescue details design (superseded by 1 December UI amendment)

Show one row per category. Merge matching facts into one value. Include details supplied only by the message or only by a form selection. Use ordinary labels and values; hide provenance badges, quotations and evidence IDs in the default view. Preserve supporting evidence internally for review. Below the rows, show **Cleaned message** and a collapsed **View original message**. The local Admin preview uses this combined card.

| Rescue details | Example Admin display |
| --- | --- |
| Location | In front of “KK” · exact landmark unconfirmed. Show the confirmed rescue pin when available. |
| People needing help | 6–8 people |
| Situation | Trapped by floodwater |
| Water depth | Unknown |
| Extra help | 1 older adult and 1 child |
| Reported urgency | Show the selected or explicitly reported value when available. |

In this synthetic example the form says 6 and the message says “8ppl”. The card displays the lowest and highest reported counts as a single range. Two matching mentions of a child produce one entry; the child and older adult are already included in the group total. A confirmed pin and a vague landmark can coexist. A nearby river reading cannot supply a missing household water depth.

### Local evidence check before Admin approval

Help Admin identify possible false or mistaken reports by comparing the SOS with independent evidence at the submitted pin and report time. Trusted code checks distance, geographic coverage and time windows; the AI summarises the findings for the approval card.

| Check | What Admin should see |
| --- | --- |
| Reported location | Compare an identifiable place in the message with the submitted pin. Show a concrete discrepancy when reliable location data places them in different areas. An ambiguous landmark such as “KK” remains unconfirmed. |
| Official flood or heavy-rain warning | Check whether an official warning covers the pin and was active when the SOS was submitted. Include its area and validity period. |
| Rainfall and river observations | Show relevant nearby measured rainfall or a river warning-threshold crossing, with station distance and observation time. Keep forecasts separately labelled. River readings cannot establish water depth at a house. |
| Flood-risk coverage | When an authorised risk layer is available, show whether the pin falls inside a mapped risk area. Treat mapped susceptibility as background context; current flooding needs separate evidence. |

Show a short **Evidence check** beside the approval action. Use **Supporting evidence** for relevant corroboration, **Discrepancy to review** for a specific opposing fact, and **Insufficient evidence** for missing, stale or inconclusive coverage. Keep mixed findings visible together. For example, “Heavy rain measured nearby; landmark unconfirmed.” Let Admin expand the sources and timestamps.

A warning or heavy rain can support local plausibility without verifying the individual SOS. Flash flooding can occur outside mapped risk areas and before a warning is issued. An absent warning, dry nearby gauge or missing feed must never label a report fake, automatically reject it or lower rescue priority. Keep urgency separate from corroboration. Admin makes the approval decision in the same one-way flow.

The local worker now evaluates location, cached warnings, rainfall and water level at report time. The Admin card displays each finding independently of the cleaned message. Use the preview's monitoring snapshot selector to compare synthetic observations with missing evidence. Three rollback checks exercised mixed observations, unavailable monitoring and an explicit locality discrepancy; each retained a readable assessment. Locality comparisons use the submitted address and explicit text clues. Place-directory matching and a flood-risk layer remain future work.

### Implemented and verified locally with controlled AI output

- **Citizen SOS → Admin review.** One assessment cleans multilingual panic typing and extracts the people, situation, location clues, water depth and support needs. The app merges those details with form selections. Admin can expand the original wording. The current pilot can display unknowns and reviewer prompts. These are internal to Admin.
- **Admin flood context.** The pilot selects supplied timestamped evidence and displays its freshness and limitations. Coverage still depends on the evidence supplied to the worker.
- **Admin → assigned Volunteer.** The assessment can suggest preparation and explain why. After Admin explicitly reviews it, the assigned Volunteer can open those suggestions in the mission. Opening the saved guidance requires no additional model call.

### Suggested rescue priority

For an assigned rescue, the Volunteer navigates to the Citizen-confirmed submission pin. A headcount conflict enables a tap-to-send question in chat. A landmark in the message stays as optional context.

The local Admin queue uses one PostgreSQL rule set. High applies to reported entrapment by floodwater, rising water with no exit, serious injury or breathing difficulty. Medium requires both a need for assistance and a safe place to wait. Low requires explicit safety and a nonurgent request. Other cases show **Needs Admin review**. The queue displays pending cases in this order: High, Needs Admin review, Medium, Low. Within each group the oldest submission comes first.

The Citizen's “Trapped by floodwater” selection establishes High even before enrichment. Text-based signals require supported excerpts from the current assessment. Headcount and monitoring checks remain visible separately. For the pilot example, Admin sees High alongside 6–8 people and the unconfirmed landmark “KK”. An approval records the suggested and confirmed levels. Changing the suggestion requires a reviewer reason. Approval stays available when urgency is unassessed.

### Proposed or unfinished

The multilingual evaluation now has 30 development and 20 held-out reports across English, Malay, Chinese and mixed messages. Expected labels are draft reviewer rubrics. Offline dataset and SDK request preflights passed, and source-grounding regressions cover the new language boundaries. The first proposed five-case batch and its budget are in [the evaluation document](evaluation/MULTILINGUAL_EVALUATION.md). No provider inference has run on these 50 cases.

Admin evidence now includes a source-backed coverage percentage. It counts sufficiently fresh usable checks across location, warning, rainfall and water level. The supporting/discrepancy/inconclusive findings stay independently visible under Show details. Missing coverage keeps manual approval and priority override available. See [the local verification report](../docs/reports/2026-11-30-multilingual-and-coverage.md).

| Where | Next capability |
| --- | --- |
| Admin flood context | Extend cache coverage and integrate flood-risk coverage when available. |
| Priority evaluation | Evaluate the pilot rules on held-out multilingual reports with reviewer-labelled urgency, including vague messages and under-prioritised cases. |
| Area briefing | Generate separate district summaries for Admin and Volunteer from trusted aggregates. Private storage and read access exist. |
| Citizen submission integration | Automatic queue/worker code and controlled normal-submit roundtrip are implemented locally. Deployment, intake activation, server configuration and paid-model acceptance are pending. The existing hosted pilot cases retain controlled saved results. |

### FIRST-01 live result and offline regression

The first live call correctly counted four people including one child. It copied the mixed-language message into the English summary, widened the message depth to the selected form range, and returned invalid evidence IDs. RescuFlow rejected it. The exact assessment payload is preserved in [the failed response](evaluation/first-01-failed.json).

The [controlled correction](../dev-mocks/first-01-corrected.json) is an offline acceptance example. Admin can compare the two source-labelled depths at `/admin/dev/panic-review?case=FIRST-01`. The message describes knee-deep water and the form records the broader knee-to-waist category. The two are compatible. A fresh model-quality check requires another separately approved live call.

The [failed live rerun](evaluation/first-01-failed-rerun.json) also copied the mixed-language text and incorrectly flagged the depth range. The message-only extractor receives the redacted SOS alone and returns English facts with source excerpts. The application attaches the message evidence ID and compares facts against saved form selections.

### Local saved-SOS message extraction

Set `AI_ASSESSMENT_MODE=message-only` in the FastAPI process to use the extractor through the authenticated `/v1/assess-sos` entry point. The default is `legacy`. The existing worker keeps its synthetic-report and local-database restrictions. This mode accepts the saved report and trusted evidence bundle, sends only the description to the model, computes count and depth conflicts in application code, and returns the existing saved assessment envelope.

Provenance retains the `sos-v2` envelope family plus the explicit `message-extraction-v1` extraction contract and actual provider input hash. The worker verifies the full saved-input hash before persistence. A provider failure leaves the original review available.

The message-only mode retains monitoring checks for Admin. Application rules now derive the previously approved urgency signals from explicit source statements, and the existing database engine ranks them. Vague, qualified or unrecognised statements remain unassessed. Source-backed preparation options require Admin review before the assigned Volunteer can read them. The local workflow tests cover these boundaries. Fresh model evaluation and real-user acceptance remain pending.

### When and where the API is called

1. **Citizen submits:** The application saves the original SOS, selected buttons and confirmed location in Supabase and returns the receipt. AI processing happens after this save so Citizen receipt and manual review can proceed independently.
2. **Queue the assessment:** The legacy pilot explicitly enqueues labelled synthetic reports. The new saved-submission integration adds a private activation setting and after-save queue, disabled by default and not yet applied to hosted. Once separately deployed and activated, a trusted worker gathers permitted context and claims each current-version job once.
3. **Worker calls FastAPI:** The worker sends the minimized report and evidence over authenticated HTTP to the private local endpoint documented below. The worker uses the RescuFlow service token for this connection.
4. **FastAPI calls OpenAI:** This is the paid step. The server-side Python adapter sends one structured-output request for the assessment, including cleanup, extracted fields and discrepancies. Configure the chosen model and provider key only on the AI server when a bounded evaluation is approved. The browser never receives either service credential.
5. **Validate and save:** FastAPI checks the response schema and evidence. The worker verifies the result belongs to the claimed input version and saves it through the trusted database command. A failed assessment leaves the original case available for manual review.
6. **Admin opens the case:** The Admin app reads the saved assessment through the protected Supabase RPC. Opening, refreshing or expanding the card uses the saved result and incurs no new model call. The assigned Volunteer can later read explicitly reviewed preparation guidance through a separate protected RPC.

**Development sequence:** Verify the UI and contracts with the controlled fixture → verify the full worker/database path locally → approve a model and numeric test budget → connect the server-side key and evaluate fresh synthetic multilingual messages → review accuracy, unsupported details, latency and cost before considering deployment. No key is required for the controlled fixture or to design the combined card.

### Local database verification — 29 November 2026

Using the same mixed-language example, the rollback test inserted a labelled synthetic SOS into the local PostgreSQL database, enqueued the same input twice, claimed one job, called FastAPI over authenticated loopback HTTP with a controlled provider, persisted the assessment and retrieved it using a synthetic authorised reviewer's database claims. It verified the original was intact and rolled back the case. The exported RPC result then passed through the real Admin response parser and Rescue details component in an integration test using a replayed RPC response. This check starts at a saved SOS and does not exercise Firebase sign-in, the Citizen submit screen, automatic queueing or live model quality.

To repeat, configure the local database DSN described below. Run the worker verification with a fresh temporary JSON output path, then set RESCUFLOW_TEST_REVIEW_EXPORT to that path when running the Admin AI Vitest suite. The fixture provider runs offline; the developer preview remains separately available after rollback.


## Multilingual SOS review (local pilot)

Open the [controlled Admin example](http://127.0.0.1:5174/admin/dev/panic-review) with the Admin development server running. It uses the same message-review component as an authorised Admin case detail. The example deliberately selects 6 people while the mixed Malay–English report says “8ppl”. The card shows 6–8 people. Expand View original message to read the submitted text. The example supplies a controlled response and performs no provider or database writes.

For new assessments, prompt version `sos-v2` returns a faithful English cleanup in the existing `summary` payload field. Admin sees message-derived facts and submitted selections together, explicit discrepancies, unknowns and internal reviewer prompts. Historical v1 results retain the AI summary label. Apply the local v2 migration before exercising the database-backed worker. Actual language quality must be evaluated using fresh model outputs.

A server-side OpenAI key and chosen model are needed when running paid inference on new reports. Agree the model and a bounded call budget before enabling the provider. The browser and the controlled example do not need that key.

[Integration plan](../docs/superpowers/plans/2026-11-24-openai-overnight-integration.md) · [Pilot execution ledger](../docs/reports/2026-11-24-openai-execution-ledger.md)

From the repository root, create `ai-service/.venv` with Python 3.11+ and install
`ai-service/.venv/Scripts/python -m pip install -e './ai-service[test,worker]'`.
Run `ai-service/.venv/Scripts/python -m pytest ai-service/tests -q`.
Tests inject a controlled provider at the external boundary; their results are not
evidence of model quality, API latency, token billing or hosted operation.
An in-memory HTTP transport check also exercises the installed official SDK's
strict-schema serialization and Pydantic response parsing without external calls.

Set server environment variables from `.env.example`; `.env` is not auto-loaded.
Run `ai-service/.venv/Scripts/python -m uvicorn app.main:app --app-dir ai-service --host 127.0.0.1 --port 8010`.
`GET /health` honestly reports unavailable when the provider is absent.
`POST /v1/assess-sos` requires `Authorization: Bearer <AI_SERVICE_TOKEN>` and a
future UTC `AI_SERVICE_TOKEN_EXPIRES_AT`. No public browser CORS is enabled.
Request/response contracts are in `app/contracts.py`; the complete synthetic
HTTP example lives in `tests/test_service_auth.py` and `tests/helpers.py`.

`OPENAI_MODEL` has no default. `AI_PROVIDER_ENABLED=false` is the safe local
default; changing it requires a separately approved numeric provider-call budget.
Finding a key does not grant spending approval. SDK retries are disabled, provider
timeout is 30 seconds, total service deadline 45 seconds and concurrency is one.
Worker attempts are independently bounded at two. Lost acknowledgements can still
duplicate external charges; this service does not promise exactly-once billing.

The service rejects invalid schemas, unknown references, non-source excerpts,
unsupported numeric output, missing/conflicting submitted counts, unconfirmed
resources and some unsafe operational claims. Resource categories are bounded.
Context numbers must come from the specifically cited evidence values. Bounded
English/Malay subject checks reject monitoring-based household-depth claims;
known resource quantity phrases are rejected even when that number appears in
the people count. These checks cover documented patterns, not all paraphrases.
Excerpts containing redaction placeholders are rejected because placeholders are
not literal fragments of the durably saved original report. The prompt asks for
unchanged non-redacted fragments; if none support a claim, generation may fail
validation and remain unavailable rather than save a fictitious excerpt.
These deterministic checks do not prove factual correctness or defeat all prompt
injection. Human review remains mandatory. Names and arbitrary identifiers cannot
be reliably removed with patterns: only synthetic inputs are approved for this pilot.
Common contact/identifier/coordinate patterns are minimized before provider input;
exact coordinates, identity fields and request references are absent from the model
contract. Prompts, report bodies and credentials are not logged by application code.
Avoid enabling SDK/transport debug logging.

Evidence selection uses trusted coordinates only, nearest five per type within
30 km, station freshness strictly below 30 minutes, two-minute future clock
tolerance, forecast fetch freshness below 15 minutes and warnings below 30 minutes.
Older station readings are explicitly historical. Exact canonical scope matching
retains broad warning labels. Selection never establishes household depth or route
safety and never fetches a new external source. Lead-owned local adapters normalize
existing approved cached/manual files before selection.

SDK structured-output and timeout/retry references verified read-only:
[Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs),
[official Python SDK](https://github.com/openai/openai-python).
Installed model compatibility has not been checked through a paid request.

### First live evaluation proposal (awaiting owner approval)

Use the four fresh synthetic reports in [the first evaluation set](evaluation/first-live.json). For FIRST-01 use the message-only extraction entry point exercised by preflight_first01.py. The saved form selections stay with the application and evaluator. The check strings stay with the evaluator. Run the cases sequentially, one attempted provider request per case. Start with FIRST-01, inspect the result and actual usage, and stop on an error, a material unsupported claim or a budget overrun risk. Count failed or timed-out attempts against the four-call limit; no automatic retries. Leave these examples out of a later held-out set.

Proposed snapshot: gpt-5.4-mini-2026-03-17. Proposed ceiling: four calls and USD 0.12 total at standard rates. Allow up to 6,000 input and 5,000 output tokens per call for budgeting; verify the full serialized request fits the input allowance before sending. At USD 0.75 per million input and USD 4.50 per million output, four such calls cost up to USD 0.108 before tax. Record validation result, omitted or invented facts, conflict handling, latency, token usage and actual cost. Grading is human/offline. [Model documentation and pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini)

Put the project key in the ignored local ai-service/.env file under OPENAI_API_KEY. Keep AI_PROVIDER_ENABLED=false until approval. Launch the private service with the file explicitly loaded into its process environment when ready. This proposal makes no API requests.

### Nearby PPS increment — 1 December 2026

Local JKM refresh and a single Nearest PPS Citizen Home card are implemented. The owner-approved first live PPS call passed on 1 December at 23:02 MYT: one attempt, USD0.00031875 before tax, no retries. The actual validated result is cached for repeat display; its separate one-call allowance is exhausted. Additional paid calls and hosted deployment are not enabled. See [PPS recommendations](PPS_RECOMMENDATIONS.md) for flow, source checks and the live result.
