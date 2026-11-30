# Corrected live saved-SOS AI test — passed

Owner approved one fresh synthetic call, maximum US$0.03 before tax, no retries. This is a separate allowance from the earlier failed request. Old evidence was preserved in its original folder; this run uses `corrected-01`.

## Actual result

- Reference: `f081b40d-c190-41c0-9a4d-c765900dcde0`.
- Real OpenAI response: HTTP 200, `gpt-5.4-mini-2026-03-17`, one attempt, 450 input and 101 output tokens, no cached tokens. Calculated standard pre-tax cost **US$0.000792**, within the approved ceiling.
- The trusted normal SOS command saved the synthetic original, its after-save trigger queued it, the worker sealed evidence, authenticated local FastAPI called the provider, and the worker validated and saved exactly one assessment. The second worker pass was idle.
- This submission used synthetic database claims through the normal trusted command; it was not entered through a real Firebase Citizen browser form.

Actual cleaned message:

> They are trapped inside a house with 4 people total. The water is up to their knees. One child is with them.

Extracted values were total **4**, **knee-deep** and **1 child**, with exact source excerpts. The clarified prompt explicitly requests a digits-only total and separate included-child fact. The normalizer still supports the source-backed combined format captured in the prior failure.

## Signed-in Admin acceptance

At 375 × 812, the actual Admin route loaded the real saved assessment. It showed the cleaned message, expandable original, confirmed submitted location, four people, one child, message knee depth and form Knee to waist with Within selected range. Document-level horizontal overflow was absent.

Approved through the normal signed-in Admin button. After reload, the AI result and confirmed High priority remained, and approval controls were removed. A trusted [readback](evidence/2026-11-30-intake-activation/corrected-01/live-readback.json) confirms approved status, succeeded AI state, one attempt, one assessment, recorded reviewer and paused intake. The earlier asynchronous UI wait expired before the first approval reply; the action was **not** resubmitted, and the later state confirmed it succeeded.

![Actual saved live AI result at phone width](evidence/2026-11-30-intake-activation/corrected-01/admin-live-phone.jpg)

Available monitoring readings are stale or missing, so evidence coverage is correctly zero and resource-review confirmation remains unavailable for that stale snapshot. This does not mean the AI extraction failed, does not label the report fake, and did not reduce urgency or block approval. No source times were invented or refreshed for this test.

## Evidence and limits

- [Exact captured response, usage and saved outcome](evidence/2026-11-30-intake-activation/corrected-01/live-result.json). Its raw transport-level `status` field retains the capturer's initial `outcome_unknown`; the top-level `outcome.state=succeeded` and independent database readback establish the final saved outcome.
- [Open the retained case](http://127.0.0.1:5174/admin/sos/f081b40d-c190-41c0-9a4d-c765900dcde0). Reading or refreshing it makes no new model request.
- All **218 offline AI regressions passed**, including previous failure replays. SDK preflight reserved at most US$0.02514825 and made zero calls before the separately approved real request. The updated runner accepts validated run IDs and refuses to overwrite an existing run result.

One new labelled synthetic report and its saved assessment/review audit are retained. Existing cases and failed-run evidence were preserved. No additional migrations, deletion, push or frontend deployment occurred. Intake was paused in finalisation, and the temporary private service stopped. This one-call allowance is consumed. A separately bounded session is needed before processing further new user messages. Broader multilingual evaluation, genuine Citizen-browser automatic submission and always-on hosting remain separate acceptance steps.
