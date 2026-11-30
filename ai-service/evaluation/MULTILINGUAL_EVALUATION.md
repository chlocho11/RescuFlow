# Multilingual SOS evaluation

This increment prepares 50 synthetic reports for the message-only assessment flow. Languages are English, Malay, Chinese and mixed messages. These are the initial language assumptions for the evaluation.

The development split contains 30 reports. Use these to inspect errors and refine implementation. The held-out split contains 20 distinct scenarios. Keep it out of prompt examples and tuning. The completed FIRST cases remain a separate regression set.

## What to grade

Each report has expected facts and forbidden claims. The human reviewer grades the actual model response for faithful English cleanup, correct group totals, children included in the total, source-backed water depth, first-hand versus secondhand information, explicit injury negation, ambiguous places and unsupported explanations. A structurally valid response can still fail content review.

The application compares the extracted facts with the form separately. A conflict must not be silently resolved by changing the Citizen's original selections. Missing or ambiguous facts remain unknown. Priority continues through the trusted existing engine.

## Offline preparation

Run the dataset preflight with the local evaluation module before proposing a paid batch. Validate split sizes, IDs, schema, scenario-family separation and the model-input boundary. A provider payload contains the redacted message alone. Expected answers, forms and scoring labels stay with the evaluator.

Recorded test results and controlled fixture checks establish local implementation behavior. Only fresh provider responses can supply model accuracy, actual latency or usage results.

## First proposed live batch

Start with five development reports spanning English, Malay, Chinese, mixed language and a difficult uncertainty/negation case. Select the exact IDs and make the reports available for owner review before dispatch.

Use the existing pinned mini model and a ceiling of US$0.03 before tax per request, up to five requests and US$0.15 in total. Check actual serialized input and output allowances before sending. There are no automatic retries. A failed or uncertain attempt consumes its allowance. Stop the batch on a material unsupported claim, source-grounding failure or request-guard error and diagnose offline.

This is a proposed budget. The current preparation authorises no new provider request. Held-out inference needs a separately approved evaluation run after the development approach is frozen.

## Acceptance evidence

Report pass/fail by case and language, count accuracy, missing facts, unsupported claims, preserved negation and uncertainty, schema failures, end-to-end Admin rendering, latency, usage and actual cost. Keep the original reports and raw responses. Human scoring remains pending until responses are available.
