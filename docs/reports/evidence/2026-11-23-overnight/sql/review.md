# Chat database review — 23 November 2026

Scope: existing `202611220001_sos_communication.sql`, local Docker database only.
Production migration was reviewed without modification. No hosted calls, commits,
service deployment, or push were performed by this agent.

Result: no blocking production SQL finding identified. Existing migration is suitable
for the approved controlled deployment, subject to the lead's hosted/integrated checks.

Reviewed properties:

- RLS is enabled; anonymous/authenticated callers cannot directly access message
  storage or identity sequence. Only the two intended public RPCs are granted to
  authenticated callers; internal context execution is revoked.
- RPC authorization uses Firebase subject/project/verified-email predicates and
  assigned case ownership plus approved Volunteer eligibility. Signature, expiry,
  and disabled/revoked Firebase-user validation remain trusted API boundary duties;
  local SQL claims are synthetic test inputs, not evidence of those API checks.
- Approval shared lock precedes request row lock, matching mission progress.
  Request row serialization makes message writes and completion atomic relative
  to each other. Rechecking assignment protects stale assignment observations.
- Duplicate keys are scoped to reference/sender/client UUID and authorized before
  retry lookup; changed content conflicts. Completed authorized retries return
  their original result while new messages are rejected.
- Payloads expose only bounded message data and partner contact. Completed or
  revoked-partner contexts hide phone; unrelated users cannot read conversation.

Fresh checks (both exit 0):

1. `supabase/tests/sos_communication.sql` through local `psql -X -v ON_ERROR_STOP=1`:
   rollback-only positive/negative suite, extended with privilege assertions,
   null body, exact 2000 Unicode characters, wrong audience/issuer and missing
   subject. Existing coverage includes 2001 rejection, blank/missing key,
   private response shape, outsiders/pending/revoked, 100-message ordering,
   completed read-only and retry behavior, contact fallback and anonymous denial.
2. `python supabase/tests/sos_communication_concurrency.py`: separate real PostgreSQL
   sessions with observed lock-held checkpoints; same UUID concurrent retry inserts
   once, send-before-completion succeeds before completion, completion-before-send
   rejects, and revocation-before-send rejects. Each competing operation was
   asserted to wait. All owned committed TEST ONLY fixtures were deleted and
   absence of request/messages/application was asserted in cleanup.
3. `git diff --check -- supabase/tests`: passed.

Raw output: `rollback-security.txt`, `concurrency.txt` in this directory.
The rollback suite leaves no fixture records; sequence gaps from rolled-back
identity allocations are expected PostgreSQL behavior. Concurrency fixture cleanup
also leaves sequence gaps. This evidence establishes local database behavior only,
not hosted API, browser, Realtime, real-device, or production delivery behavior.
