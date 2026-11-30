# Hosted Admin queue and AI card migration audit

Audited 30 November 2026, 10:54 MYT. Target: RescuFlow production project `hakzfybequdjnkczexhy`. All hosted queries used the CLI's `--read-only` mode. No deployment, DDL, data changes, model calls or secret output occurred.

## Confirmed cause

Hosted migration history contains 20 versions, including registration, rescue review/assignment/progress, communication, Volunteer case map, push and official-warning history. It does **not** contain the six local AI-era migrations listed below.

Catalog inspection confirms that all five AI tables, the AI input-version trigger, the assessment read RPC and all priority functions are absent. The review-decision table has only its original four columns; it has none of the three priority audit columns. This is an absent database implementation, rather than merely a stale PostgREST cache.

The browser's `42703` priority-field error is explained by missing **computed-field functions**. Do not add `priority_level`, `priority_reason` or `priority_order` columns to the SOS request table. The existing priority migration implements them as restricted functions on a request row.

The required baseline tables exist with RLS enabled: requests, review decisions, reviewers, mission assignments and Volunteer applications. Hosted function-body fingerprints for `firebase_owner`, `can_review_citizen_sos`, `review_citizen_sos` and `sos_communication_context` match the corresponding local baseline bodies (the local original review function is now named `apply_citizen_sos_review`). Actual signed-in reviewer access was independently verified in the preceding acceptance check.

Evidence: [read-only query](evidence/2026-11-30-hosted-ai-audit/catalog.sql) and [hosted catalog result](evidence/2026-11-30-hosted-ai-audit/catalog-result.json). The result contains schema metadata only.

## Exact proposed application set, in order

| Order | Migration | Purpose and effect |
| --- | --- | --- |
| 1 | `202611240001_sos_ai.sql` | Creates five private AI tables, input-version tracking, bounded synthetic-job commands, private Admin assessment reads, reviewed Volunteer resource reads and briefing storage. Backfills input-version/hash rows for existing SOS records. Does not change original reports or enqueue analysis automatically. Required by the priority migration. |
| 2 | `202611280002_sos_ai_cleaned_message.sql` | Upgrades the saved analysis envelope to `sos-v2`, makes jobs unique per original input version, and updates enqueue/claim commands. Needed for the current cleaned-English/combined-details contract and existing local worker behavior. No job exists on this hosted target yet. |
| 3 | `202611290001_sos_review_priority.sql` | Adds suggested/confirmed priority and reason to the private decision audit; creates computed priority fields and trusted override command; preserves the old review API via a wrapper. Requires a reason when overriding, locks the pending request, and rejects a repeated decision. Fixes the queue query. |

The immediate missing queue/read contracts come from steps 1 and 3. Include step 2 to match the current reviewed `sos-v2` application, rather than deploying a partially outdated AI contract. None of the three starts a worker, invokes OpenAI, schedules monitoring or enables automatic processing of real SOS reports.

The base migration also contains private resource/briefing infrastructure already bundled into that migration; it does not generate briefing content. No new migration is needed specifically for Evidence coverage: usable/freshness metadata lives inside the saved evidence JSON, and the current local Admin component renders it.

## Other pending files: exclude from this application set

| Migration | Why excluded |
| --- | --- |
| `202611290002_mission_chat_questions.sql` | Volunteer chat suggestions; not a dependency of the Admin queue, card or priority decision. Its initial implementation includes the subsequently retired landmark question. |
| `202611290003_sos_landmark_check.sql` | Retired KK lookup infrastructure. Not needed for this increment. |
| `202611290004_retire_landmark_lookup.sql` | Removes/replaces functions introduced by the preceding chat/landmark chain. Applying it alone would fail because the functions it drops do not exist on hosted. Defer this chain; any later chat rollout should use the owner's current headcount-only design. |

Do not run a blanket migration push of all pending files. The first required migration is older than the already recorded `202611280001` official-warning-history migration. Use a selective, history-aware application of exactly the three approved versions, with each migration and its history entry committed atomically. Do not mark an unapplied version as applied, modify old applied versions, or reapply existing rescue/notification prerequisites.

## Application review and verification sequence

This is a proposed plan, **not deployment approval**. Before execution, reconfirm the target and unchanged file hashes below, take the appropriate schema/recovery checkpoint, and check for schema drift since this audit. The migrations contain transactional DDL, a hash backfill and an ALTER of the review-decision table; plan for their locks. No destructive rollback should be attempted after new writes without reconciliation.

After separate owner approval:

1. Apply the three versions in the stated order and record their migration history atomically. Their existing schema-reload notifications run at commit. Confirm tables, RLS/grants, all three computed fields and the two required RPCs are exposed as intended.
2. Refresh the signed-in local Admin queue against hosted. Existing cases without an analysis should load with **AI assessment unavailable**, while original reports and manual review remain accessible. These migrations alone cannot populate the AI card.
3. Use separately authorised, clearly labelled synthetic records and a controlled saved assessment to test the populated card without a provider call. The current local worker deliberately refuses hosted databases; do not remove that guard or point it at production. Any controlled hosted seed needs its own bounded trusted command/application plan and test-record accounting.
4. At phone width, verify coverage/details, approval with low/zero coverage, unchanged suggested urgency, blank override rejection, successful reasoned override, persisted decision/reviewer/time, refresh persistence and repeat-decision refusal. Preserve existing real reports and disclose retained/cleaned synthetic records. Keep real Firebase browser acceptance distinct from SQL claims and mocked-route tests.

No frontend hosting deployment or provider key is needed to exercise the current local Admin frontend after the database contract is available. A deployed frontend release, automatic enqueue and a hosted AI worker are separate rollout items. The prior local SQL and route checks do not substitute for an application rehearsal against the exact hosted baseline; no such rehearsal or migration execution was performed during this read-only audit.

## Reviewed source fingerprints

SHA-256 of the current migration file bytes:

```text
202611240001_sos_ai.sql
CD13FA72DA57C7F224B1C1940E064756BA54B40B44A018F44B7351B572135791

202611280002_sos_ai_cleaned_message.sql
1C12FC6B922BFE3E68606A4F5C523713F40CA8E4E7F9CFB8D328EA7E4C7BB71D

202611290001_sos_review_priority.sql
52265E012BCE73BDCA350EEEE832AABCDE2F57D6B7D5F28B612A66C913CA7734
```
