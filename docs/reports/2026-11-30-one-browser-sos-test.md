# One localhost browser SOS test window

The owner clarified that linking/hosting does not require ten model calls and requested trying one submission. The optional ten-call allowance was not needed or consumed. The prepared window permits **one labelled browser SOS**, maximum **US$0.03 before tax**, without automatic retries.

`scripts/serve-one-sos-test.py` loads the existing ignored server configuration, starts temporary authenticated loopback FastAPI, enables intake, and waits for the next new `TEST ONLY` SOS through the normal Citizen UI. It does not seed a report or use synthetic authentication claims. The private worker then processes the saved submission through the existing commands. It pauses intake and stops after one processed case, timeout or an error. An unlabelled waiting report stops the trial before a model request rather than consuming the test allowance.

The provider binds its single-request guard to the actual redacted test sentence when it arrives. Linking, queue polling, opening Admin and reading saved results make no OpenAI calls. Oversized requests are rejected before a paid attempt. Three focused offline guard tests passed: a dynamic test sentence can reach only one guarded request, unlabelled/extra private input cannot reach the provider, and an oversized request makes zero paid attempts.

The session's reference/state/usage accounting is stored under ignored `ai-service/evaluation/results/<run-id>/session.json`; no user message, model text, contact information, key or token is written to that log. The session refuses reuse of its lock file. The general worker and provider environment flags remain false; this is an explicitly bounded temporary test, not always-on activation.

At the readiness check for `browser-one-01`, the local state was **ready**, with no processed submission yet. Its deadline is 30 November 2026 at **23:08 MYT**. Actual Firebase Citizen form submission, inference outcome and Admin review for this window remain pending the owner's test input; readiness is not a passing browser-flow result.

Use the opened [Citizen SOS form](http://localhost:5173/sos), sign in as Citizen if required, and submit one short synthetic sentence beginning `TEST ONLY —` with test form selections. The owner is asked to return control/reply after submission so the actual saved result can be checked. If the window expires without a model request, the allowance is unspent; inspect the session state before restarting and never launch overlapping workers.

## Connection recovery — 1 December 2026

The first window stopped before a provider attempt; intake was subsequently confirmed disabled using the trusted database command. Read-only REST checks returned 200 with no pending work. Added bounded recovery for harmless queue reads and idempotent pause requests, while keeping claim commands and model requests non-retrying. A lost activation reply now still triggers pause. Safe exception codes are recorded without response bodies or credentials. Eight offline browser-trial tests cover these boundaries.

The next actual signed-in Citizen submission, `026e0d09-abcf-4237-bea0-1dd87716db05`, was received through the real form. It failed before the provider because unselected optional urgency was saved as an empty string. Provider attempts: 0; cost: US$0; intake automatically confirmed paused. The labelled test record is retained with its original and manual review available. This is a real browser failure finding, not a successful AI result.
