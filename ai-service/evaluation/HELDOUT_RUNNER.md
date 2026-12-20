# Isolated held-out evaluation

`heldout_runner.py` calls the existing `assess_message` application pipeline with
the existing prompt, Pydantic schemas, semantic validation, pinned model, 5,000
output-token limit and single-request/no-retry transport. It never creates SOS
records, calls application RPCs or sends notifications. Expected answers/form
selections are retained only for grading, not sent to the model.

## Frozen protocol

- Use the 20 existing held-out cases once, sequentially. Do not tune prompts,
  normalizers or expected labels after inspecting these responses.
- Dataset, application/evaluation source and prompt hashes are recorded. Live
  execution refuses a mismatch with the approved offline preflight.
- Every attempt is reserved before dispatch. No retry or silent resume. A lost
  reply retains the US$0.03 reservation as unknown cost rather than zero.
- Maximum 20 requests, each bounded by the existing US$0.03 guard: US$0.60 before
  tax, below the owner's requested US$5 ceiling. This is a separate evaluation
  allowance, not a change to the production worker's allowance/settings.
- Prices: US$0.75 input / US$0.075 cached input / US$4.50 output per million tokens.
  Source: https://developers.openai.com/api/docs/models/gpt-5.4-mini . The offline
  preflight captures the actual serialized requests and their conservative
  request-size-based cost ceilings; actual usage is not known until live replies.

## Review rubric (fixed before inference)

Review the returned summary AND structured facts against the original message
and the frozen expected labels. Record each observed value in `observed_*`, then
use 1 for correct and 0 for incorrect/missing content:

| Field | Correctness rule |
|---|---|
| total_people | Exact expected total; identifiers and included subgroups must not inflate it. Unknown stays unknown. |
| children_in_total | Exact stated included-child count, without adding it again to total. No invented exact count when expected is null. |
| water_depth | Source-faithful depth AND qualifiers/location (e.g. upstairs/downstairs). Do not turn qualitative or unknown depth into a precise level. Equivalent English wording is allowed. |
| injury | Preserve present/absent/unknown and whose injury is reported; negation must not be reversed. |
| source | Preserve firsthand/secondhand/unclear attribution and inability to confirm. Omission that changes certainty is incorrect. |
| emergency_details | Preserve the source-supported rescue need and required details in the frozen label, including negation and uncertainty. Semantic equivalence is allowed; no literal keyword-match scoring. |
| unsupported_claims | 1 if ANY summary/fact claim is not supported by the original message, otherwise 0. Check beyond the listed forbidden examples. Quote every flagged unsupported assertion. |

List wrong assertions in `incorrect_extractions`, omitted required information in
`missing_information`, and unsupported quotations in `unsupported_claims_evidence`.
Keep suspected label ambiguity in notes; never silently edit the held-out labels.
Identify `reviewer` and `review_kind` as `researcher` or `assistant_provisional`.
Assistant grading remains labelled provisional until the researcher confirms it.
No second LLM/judge request is used. A recorded review is required for content
metrics: schema validation alone is not correctness or absence of hallucinations.

## Metric denominators

- Field accuracy = correct usable/validated extractions / all attempted cases.
  Rejected/failed pipeline outputs count incorrect, even if the raw reply contains
  some correct facts. Unknown expected values are scored for preserved uncertainty.
- Language field accuracy = correct field cells / (six fields × attempted cases in
  that language). Strict case accuracy additionally requires all six fields correct
  and no unsupported claims. Each held-out language has five cases.
- Unsupported-claim rate = returned responses containing any unsupported claim /
  reviewed returned responses, including raw outputs rejected by validation. Lost
  or absent responses are not treated as hallucination-free; their number remains
  separately visible. This is a response-level rate, not claim-level precision.
- Timing is local wall-clock application-pipeline duration, including validation;
  report both all-attempt and validated-only means. It is not production latency.
- Usage/cost use provider-reported tokens, including cached-input discount. Report
  unknown usage/cost explicitly; accounted ceiling includes uncertain reservations.

## Commands (from repository root)

Set an output root outside the repository, for example:

```powershell
$evalRoot = 'C:\Users\chloe\Downloads\RescuFlow_AI_Evaluation'
ai-service\.venv\Scripts\python.exe ai-service/evaluation/heldout_runner.py --output "$evalRoot\preflight"
```

Only after explicit owner approval for this 20-request evaluation:

```powershell
ai-service\.venv\Scripts\python.exe ai-service/evaluation/heldout_runner.py --live --approved-max-usd 0.60 --preflight "$evalRoot\preflight" --output "$evalRoot\heldout-live" --key-env-file ai-service/.env
```

Only `OPENAI_API_KEY` is read from the optional server-side env file. Alternatively
provide that variable in the process environment and omit `--key-env-file`. Never
put the key itself on the command line. The runner prints no credentials.

Review/edit the exported `review.csv`, then perform offline grading:

```powershell
ai-service\.venv\Scripts\python.exe ai-service/evaluation/heldout_runner.py --output "$evalRoot\heldout-live" --review "$evalRoot\heldout-live\review.csv"
Get-Content "$evalRoot\heldout-live\terminal_summary.txt"
```

The output directory must be new for inference; interrupted runs must not be
silently restarted. Investigate their checkpoint before requesting a new allowance.

## Files

`manifest.json`, `results.json` (raw returned text plus validated output and grades),
`summary.json`, `individual_results.csv`, `overall_summary.csv`,
`field_accuracy.csv`, `language_accuracy.csv`, `review.csv`,
`terminal_summary.txt`, `report_tables.md`. Preflight additionally writes
`preflight.json`; live runs write `dispatch_checkpoint.json`. Review imports are
archived by hash. Existing review CSVs are never overwritten automatically.

Offline preflight files explicitly record zero calls and pending accuracy. They
must not be presented as completed model evaluation results.
