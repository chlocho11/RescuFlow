# Actual Citizen browser → AI → Admin approval — 1 December 2026

## Result

Passed the normal signed-in Citizen form using Firebase session and synthetic test contact details, a public Sunway University location, and the message:

> TEST ONLY — tolong, kami traped dlm rumah, 4 org semua incl 1 budak. air paras lutut, need rescue pls.

Form selections: trapped by floodwater, four people, Knee to waist, Child; optional urgency deliberately unselected.

Successful reference: `92fb28ee-b9ff-45a6-b02b-ec7d68c49298`. Saved assessment: `749d78ac-7225-4c45-af42-c9232ac1c0ac`.

Actual saved cleaned message:

> Help is needed. The sender says they are trapped inside a house with 4 people total, including 1 child. The water is knee-deep. They are requesting rescue.

Admin Rescue details showed four people, one child, message depth knee-deep and form depth Knee to waist, labelled Within selected range. Original message expands separately. Suggested/displayed priority was High from the trusted existing engine. Approval kept that assessment; no explicit priority override was submitted (`priority_level` remains null). Actual signed-in Admin approval succeeded and persisted after reload. Citizen Track displayed Approved at 00:51 MYT, Awaiting a Volunteer, and Assigned pending.

At 375 × 812, Admin document width was 360 px with no horizontal overflow. Original expansion and approval were exercised at phone width; screenshots include before/after decision. These are browser viewport checks, not a physical-phone test.

## Usage and safeguards

One provider HTTP request, gpt-5.4-mini-2026-03-17; 454 input tokens, 136 output tokens, no cached tokens; calculated actual cost US$0.0009525 before tax. No paid retries. Trusted readback confirms one succeeded job attempt, one saved assessment and approved request. Intake was automatically paused and independently read back as disabled; the temporary FastAPI/worker process exited. The low-level transport's `outcome_unknown` label is not the final assessment outcome: the worker succeeded and saved result was verified.

Existing readings are historical/missing, so evidence coverage is correctly 0/4 and does not certify the report as genuine. Low coverage did not block approval. Resource suggestions were unavailable for this actual output; no preparation claim is made.

## Fixes and regression verification

- Safe queue GETs and idempotent pause may recover from transient transport failures. Claims, inference and uncertain result writes never automatically retry. A lost activation reply still triggers pause; diagnostics contain safe codes only.
- The real form saves unselected optional urgency as an empty string. The AI contract now maps that exact empty selection to null/unknown, leaving the saved original unchanged. The failure was reproduced offline before the fix.
- Full offline AI suite: 227 passed, one pre-existing Starlette/httpx deprecation warning.

The earlier actual-form reference `026e0d09-abcf-4237-bea0-1dd87716db05` remains failed from the pre-provider optional-urgency bug, with zero paid attempts and US$0 cost. It was not reset or presented as a success. Both new labelled synthetic records are retained. Existing real records and unrelated working-tree edits were preserved. No frontend deployment or further migration was performed.

## Try the saved result

[Admin case](http://127.0.0.1:5174/admin/sos/92fb28ee-b9ff-45a6-b02b-ec7d68c49298), signed in as an authorised Admin. [Citizen Track](http://localhost:5173/track), using the Citizen account that submitted the test.

The database/queue is hosted, but this verification used a temporary local private Python service/worker. This does not establish always-on hosted AI operation. New submissions while intake is paused will still save for manual review, but will not automatically consume provider calls. A durable deployed worker, its secret configuration and an approved ongoing spending allowance remain needed for unrestricted self-testing. The one-call allowance is now consumed.

Evidence: `evidence/2026-12-01-citizen-ai/admin-phone.jpg`, `admin-approved-phone.jpg`, `trusted-readback.json`, and `session-result.json`. No provider key or session credential is included.
