# FIRST-01 through FIRST-04 results

The initial set is complete. All four latest captured responses pass the current saved-review adapter and Admin regression checks. This includes application corrections demonstrated offline. The original model outputs remain unchanged in the evaluation records.

| Case | Actual response outcome | Current application result |
| --- | --- | --- |
| FIRST-01 | Faithful English summary. Initial validation rejected total formatting and a child classified as a second total. | Source-checked normalization preserves four people including one child. Knee-deep is compatible with the knee-to-waist form range. |
| FIRST-02 | Passed extraction validation and core content review. Upper-floor detail appears in the summary but was omitted as a separate fact. | Five reported people and three selected people display as 3–5. Walking difficulty and evacuation are preserved. |
| FIRST-03 | First attempt introduced an unsupported cause and failed content review. Requested retry kept uncertainties separate but initially failed quotation formatting validation. | Exact source wrapper normalization allows the faithful retry. Shop M remains ambiguous and depth stays unknown. |
| FIRST-04 | Summary preserved the neighbour's report, the Citizen's inability to see it and the absence of injury. Structured trend and injury facts were misclassified. | Source-bound application normalization retains attribution and uncertainty under reported conditions. Water depth stays unknown. No additional preparation is inferred from the neighbour's report. |

## Latest FIRST-04 call

> The citizen says there are 3 people. A neighbor messaged that the water outside has risen, but the speaker cannot see it from here. No one is hurt.

One attempt, no paid retries. Usage was 356 uncached input and 137 output tokens, US$0.0008835 before tax. Runtime was 11,250 ms. The captured output is in `ai-service/evaluation/first-04-live.json`.

## Verification and viewing

The full Python suite passed 149 tests, including the four recorded-response replays and qualified-source checks. The Admin suite passed 31 tests. Two optional standalone export checks skipped without their environment paths; the recorded exports are exercised by the four-case Admin suite. The Admin production build passed. FIRST-04 fitted a 375 × 812 touch viewport without horizontal overflow. Its saved-worker and private reviewer-read check rolled back all test records.

- [FIRST-01 saved review](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-01-saved)
- [FIRST-02 actual output](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-02-live)
- [FIRST-03 actual retry](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-03-retry)
- [FIRST-04 actual output and corrected classification](http://127.0.0.1:5174/admin/dev/panic-review?case=FIRST-04-live)

The monitoring snapshots in these previews are synthetic. They demonstrate evidence handling and do not represent current weather.

## Next phase

Prepare the agreed multilingual evaluation with a held-out subset and human labels for extracted facts, uncertainty, unsupported claims and urgency. These four cases form a regression set and must stay outside that held-out subset. A new provider run needs a separately approved budget. Four worked examples establish local behavior on those examples and do not measure broad model accuracy.
