# Overnight SOS AI pilot implementation plan

The milestone for 29–30 November is a repeatable evaluation of the message-only SOS contract. The source of truth is the [pilot specification](../../../ai-service/README.md) and the [four existing synthetic cases](../../../ai-service/evaluation/first-live.json). The saved-SOS worker still uses the broader assessment contract.

| Order | Work | Acceptance |
| --- | --- | --- |
| 1 | Replay FIRST-01 offline through the message-only adapter. Exercise the one-call runner with controlled success and failure. | The model receives the redacted SOS alone. The application checks form selections. The runner defaults to offline, bounds spend before transmission and never automatically resends a failed or uncertain request. |
| 2 | Exercise the three remaining prepared cases with controlled outputs while live testing awaits approval. | FIRST-02 preserves five reported versus three selected, upstairs and limited mobility. FIRST-03 keeps the ambiguous shop and unknown depth. FIRST-04 preserves secondhand rising water and the explicit absence of injury. Record these as fixture checks. |
| 3 | Verify the Admin result and regressions. | At phone width, FIRST-01 shows four people including one child, the English summary, original message, and both depths with the application comparison. Run the AI suite and Admin AI tests. Record results and local commits. |
| 4 | With fresh owner approval, run FIRST-01 once live using the simplified contract. | Agree model, maximum cost, call count and retry policy before sending. Record output, excerpts, validation, latency and cost. A copied summary, invented fact, lost uncertainty, or false conflict fails acceptance. |
| 5 | Decide from the live result. | On failure, preserve the response and reproduce it offline. Fix the smallest demonstrated cause, rerun regressions and obtain fresh approval before another paid attempt. On success, propose a bounded FIRST-02 to FIRST-04 live batch. |

Continue fixing local failures through verification. Keep the original SOS and existing rescue approval, evidence, priority and chat flows intact. Real multilingual quality and end-to-end saved-SOS integration require their own evidence before marking the AI milestone complete.
