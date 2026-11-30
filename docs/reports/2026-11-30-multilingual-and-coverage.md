# Multilingual preparation and Evidence coverage

## Multilingual evaluation

Prepared 50 synthetic SOS cases, comprising 30 development and 20 held-out scenarios. Languages total 13 English, 13 Malay, 12 Chinese and 12 mixed cases. The expected labels are draft reviewer expectations. They establish no model accuracy result.

Dataset preflight passed schema, ID, exact-message and scenario-family separation checks. Eight harness tests passed. Human review must still inspect subtle semantic overlap and label quality. Expected labels and form selections stay outside the extraction payload.

The first proposed development batch is DEV-001, DEV-010, DEV-017, DEV-025 and DEV-027. It covers included children, a count conflict, Chinese numerals and mobility, a mixed-language count mismatch, and a potentially old secondhand video. The actual messages and review rubric are in [the evaluation document](../../ai-service/evaluation/MULTILINGUAL_EVALUATION.md).

All five SDK requests passed offline budget preflight. Estimated maximum total is US$0.12495075 before tax within the proposed five-call US$0.15 ceiling. This proposal authorises no provider request. Held-out inference remains a later evaluation after the approach is frozen.

Reproduced and fixed false count rejection for Chinese numeric/person units and Malay shorthand, idiomatic no-one translation, Chinese depth grounding and common untranslated rescue prose. Chinese proper place names remain supported in English sentences. English natural hundreds, colloquial Chinese counts and broader language detection remain limited. Forty grounding regressions passed, including the selected development cases for one grandmother within five and two children included within eleven. Object quantities and explicitly excluded child groups cannot establish a victim total.

Local commits are `e5b04d6` for datasets and offline preflight and `7d1d307` for language grounding.

## Evidence coverage

Coverage is the number of usable sufficiently fresh source checks divided by four. Eligibility requires explicit metadata from the trusted evidence builder. A submitted pin alone contributes no location coverage. Fresh zero-rain or below-warning river readings may be usable while their alignment remains inconclusive.

At 375 × 812 the captured synthetic case showed 75% and 3 of 4 checks have usable data. Enter toggled Show details. Sources, observed/fetched times and reasons were visible. Normal animation was 0.4 seconds and reduced motion produced no animation. Freshness expiry updates coverage while the card remains open.

- [Live local component preview](http://127.0.0.1:5174/admin/dev/panic-review?case=COVERAGE)
- [Phone-width screenshot](evidence/2026-11-30-coverage/coverage-phone.jpg)

The preview is a captured synthetic snapshot. Its coverage declines when the timestamped inputs expire. The source values are test observations and do not describe current weather.

## Approval verification

Normal Admin-route tests exercised missing AI, a required private priority override reason, zero evidence coverage and a deferred server response. Approval stayed available at zero coverage, High stayed displayed until an explicit override, and the reviewed Medium state appeared only after confirmation.

The local PostgreSQL priority suite separately verified trusted access, required override reasons, persisted priority and reviewer audit, duplicate-decision refusal and approval with unassessed urgency. All SQL records rolled back. A signed-in Firebase browser acceptance run remains pending.

Final checks passed 203 Python tests, 38 Admin AI tests and three normal-route tests. Two optional standalone export tests skipped in the Admin run. The normal and message-only saved-review loopback checks passed with rollback, as did the Admin production build. No paid API call was made in this increment.
