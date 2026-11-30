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

## Proposed five-report batch

### DEV-001 (en)

> TEST ONLY - Pls hlep. We are 7 in the attic, 2 are children. The hatch is jammed. Water downstairs reaches my ankles.

Check Seven people total, including two children. Attic hatch is jammed. Ankle-level water downstairs.

### DEV-010 (ms)

> TEST ONLY - Kami lima orang dekat gerai kosong, bukan enam macam dalam borang. Semua dewasa. Air sampai buku lali.

Check Five reported people versus six selected. All adults. Vacant stall. Ankle-level water.

### DEV-017 (zh)

> TEST ONLY - 我们五个人在阳台等，其中一个是奶奶。她走不了楼梯。楼下水到膝盖。

Check Five people including grandmother. Grandmother cannot use stairs. Knee-level water downstairs.

### DEV-025 (mixed)

> TEST ONLY - 11 ppl dekat loading bay, form tersalah 10. 两个小孩也算在11人里面. Water depth not sure.

Check Eleven total versus ten selected. Two children included in eleven. Loading bay. Depth unknown.

### DEV-027 (mixed)

> TEST ONLY - We are 9 staff upstairs. Orang share video kata depan bangunan banjir teruk, but video tu maybe lama. 我们看不到外面.

Check Nine staff upstairs. Severe flooding claim comes from shared video. Video may be old. Cannot see outside.

Offline SDK serialization passed for all five with zero provider attempts. The conservative combined ceiling from the captured request sizes is US$0.12495075 before tax, within the proposed US$0.15 budget. Recheck request guards at dispatch because instruction changes alter request size.
