# Hosted intake setup and one real AI test

30 November 2026. Owner authorised the new queue setup and subsequently one synthetic model call, maximum US$0.03 before tax, no retries.

## Architecture and deployed state

RescuFlow retains a Python FastAPI backend for AI processing. Application persistence, identity checks, ownership, mission transitions and Admin approval use trusted Supabase commands instead of Python application CRUD.

```text
Citizen frontend -> Supabase: save original SOS and queue its version
                               |
                       private worker on laptop
                               |
                       local Python FastAPI -> OpenAI
                               |
Admin frontend <- Supabase: saved validated result <- worker
```

The worker connects outbound to hosted Supabase. Supabase does not try to call the laptop's localhost endpoint. The frontend never receives the server key or calls the AI service directly. A future hosted deployment can move the worker and Python service to a server while preserving the frontend's Supabase boundary.

Applied **only `202611300001_sos_ai_submission_queue`**, with its history entry in the same transaction. History increased from 23 to 24 versions. Chat/retired-landmark migrations remain untouched. Private intake settings are not readable by anonymous clients; browsers cannot claim jobs. [Before](evidence/2026-11-30-intake-activation/before.json), [after](evidence/2026-11-30-intake-activation/after.json).

Configured the existing server credential directly into ignored `ai-service/.env`, without printing or committing it. No new credentials were created. The environment uses message-only mode, with provider and worker enable flags false. The actual test used a temporary authenticated loopback service with the one-request budget guard. That service shut down after the test; there is no ongoing background worker.

## Actual live result

- Reference: `c3e29e38-dcd0-4833-ab17-21ab4fb890a3`.
- Submitted through the trusted normal SOS command using clearly labelled synthetic database claims. This was **not a real Firebase Citizen-browser submission**.
- The normal after-save trigger queued the job; the private worker sealed actual cached/manual monitoring context, called authenticated local FastAPI, and made exactly one OpenAI request.
- Model: `gpt-5.4-mini-2026-03-17`; HTTP 200; 401 input and 100 output tokens. Calculated standard pre-tax cost: **US$0.00075075**, within the US$0.03 allowance. No retry.
- **Failed live output validation.** The returned people value combined a total and subgroup: `4 people total, including 1 child`. The original strict total-field contract rejected it. The failure was saved; it was not presented as a successful AI assessment.

Actual returned cleaned message:

> The citizen says they are trapped in a house with 4 people total, including one child. The water is knee-deep.

The source and complete response are preserved in [live-result.json](evidence/2026-11-30-intake-activation/live-result.json). It contains synthetic data and usage only, not credentials or lease tokens. The saved result confirms intake was paused in the test's finalisation step, and the second worker pass was idle.

## Offline fix and manual-review verification

Reproduced the captured formatting failure before changing normalization. The app can now split the supported combined value into total `4` and extra help `1 child`, using its exact original quotations. Missing total evidence, an unsupported subgroup count, and excluded children remain rejected. The English cleanup and depth remain unchanged. **218 offline AI tests passed.** No additional paid inference was performed.

The failed hosted job was **not** rewritten as successful after this offline correction. In the actual signed-in Admin page at phone width, AI remained unavailable, the original report was expandable, High priority remained visible, and manual approval succeeded. Reload showed confirmed High and removed approval controls. This verifies failure fallback, not a successful live AI card.

The final trusted [readback](evidence/2026-11-30-intake-activation/live-readback.json) confirms approved/High, one failed AI attempt, no saved assessment, a recorded reviewer, paused intake and 24 migration versions. The offline count correction is local commit `0cfe71b`.

![Original SOS remains available for manual review](evidence/2026-11-30-intake-activation/manual-review-phone.jpg)

## Current test access and remaining work

[Open the retained test in local Admin](http://127.0.0.1:5174/admin/sos/c3e29e38-dcd0-4833-ab17-21ab4fb890a3). It is now approved following the actual browser check. The TEST ONLY report, failed job and review audit are retained; nothing was permanently deleted. The two earlier hosted synthetic cases also remain.

Intake is paused; the provider and worker flags remain off. New submissions do not consume model credit. This one-call allowance is exhausted even though it cost less than its ceiling. A fresh allowance is needed for a new paid test of the corrected parser. Regular always-on operation and genuine Citizen-browser automatic processing remain separate acceptance steps. The [setup guide](../../ai-service/SAVED_SOS_SETUP.md) describes server configuration and the intended running arrangement.
