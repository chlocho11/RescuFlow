# Hosted AI migrations and signed-in Admin verification

Completed on 30 November 2026 against project `hakzfybequdjnkczexhy`, using the local Admin frontend and hosted Supabase. This is not a frontend hosting release or a real-phone test. No paid provider request ran.

## Applied scope

Applied only these reviewed migrations, in order, with each history entry in its migration transaction:

1. `202611240001_sos_ai.sql`
2. `202611280002_sos_ai_cleaned_message.sql`
3. `202611290001_sos_review_priority.sql`

Verified the original source hashes, captured the prior catalog and original review function, and checked the final catalog. Migration history increased from 20 to 23 versions with exactly those additions. Versions `202611290002`, `202611290003` and `202611290004` remain unapplied. No worker, schedule, automatic enqueue for real reports, or hosted AI service was started.

[Before](evidence/2026-11-30-hosted-ai-application/before.json), [after](evidence/2026-11-30-hosted-ai-application/after.json), and [original review definition checkpoint](evidence/2026-11-30-hosted-ai-application/checkpoint-result.json). The exact executed SQL and results are alongside these files. This scoped checkpoint is not a full project backup.

## Controlled synthetic inputs

Two reports use the dedicated non-person UID `TEST-ONLY-HOSTED-AI-20261130`. Their descriptions and location labels say TEST ONLY. Saved analysis is explicitly labelled a controlled fixture with no provider request and synthetic monitoring data. Enqueue, claim and finish commands persisted it without invoking FastAPI or OpenAI. This tests saved-result delivery and review, not fresh inference or actual weather accuracy.

| Reference | Coverage | Browser result |
| --- | --- | --- |
| `815273f7-0886-4158-9fcf-e22ececbcf63` | 75%, three usable checks | Suggested High. Blank override reason rejected. Admin changed to Medium with a recorded TEST ONLY reason and approved. |
| `0149500c-e922-47dc-8f3a-3e5ebd65d0b2` | 0%, no usable monitoring evidence | Suggested High remained High. Admin could approve despite missing evidence. |

Both used the mixed-language example about four people trapped at home, knee-level water and one child. Admin saw the English cleaned message, four people, message “knee-deep” beside form “Knee to waist”, compatibility indication, and expandable original. This run introduces no 3–5 count conflict: that remains the separately recorded FIRST-02 scenario.

## Actual signed-in browser verification

The restarted DevTools browser did not share the owner's session. The acceptance actions therefore used the owner's already signed-in in-app browser through CUA, at an explicit **375 × 812** viewport. The normal protected `/admin/sos` route loaded real hosted data after migration. Only the exact synthetic report URLs were acted on.

- Evidence coverage displayed 75% with three of four usable checks. A confirmed pin alone did not contribute location-check coverage. Keyboard Enter expanded Show details, including sources, source times and alignment labels. Water-level coverage could be usable while alignment was inconclusive.
- Original message expansion preserved the panic-typed input beside the English cleanup. No new analysis ran on expansion or reload.
- The normal priority selector and Approve request action rejected the empty reason. After the reasoned override, the reviewed Medium state was confirmed and survived a reload. Approval controls were absent afterward.
- The zero-coverage case remained High and could be approved through the same normal entry. High and zero coverage survived reload, and approval controls were absent.
- Both phone-width pages had no document-level horizontal overflow. This is browser viewport emulation; physical-device verification is separate.

Trusted read-only database queries confirmed `approved` status for both, High → Medium and High → High audits respectively, a reviewer and review timestamp, the exact override reason, and one saved assessment each. The evidence masks reviewer identity to a presence flag: [confirmed decisions](evidence/2026-11-30-hosted-ai-application/decisions.json).

Separate hosted rollback-only SQL checks used the recorded reviewer context to exercise server guards: blank override rejected with the pending state unchanged, and repeated decision rejected. The transient third probe rolled back. This is a controlled database test, not another Firebase sign-in or stale-browser duplicate submission: [guard results](evidence/2026-11-30-hosted-ai-application/decision-guards-result.json).

## Phone captures and local correction

- [AI card, original and 75% coverage](evidence/2026-11-30-hosted-ai-application/ai-card-phone.jpg)
- [Confirmed Medium override and submitted location](evidence/2026-11-30-hosted-ai-application/override-phone.jpg)
- [Zero coverage and missing evidence](evidence/2026-11-30-hosted-ai-application/zero-coverage-phone.jpg)

The browser check exposed a local display bug: Rescue details read only an AI location clue and showed Unknown despite a confirmed saved address elsewhere on the page. A focused regression first failed in both no-clue and clue-present scenarios. The correction uses the confirmed address and retains any distinct message landmark separately; it does not make a pin count as usable evidence. An unconfirmed address still does not become a confirmed rescue location.

Six focused tests passed, including the three normal Admin-route checks, and the Admin production build passed with its existing large-bundle warning. The location correction was rechecked in the actual signed-in phone-width page. It is a local frontend change; no frontend was deployed.

## Test-record accounting

The two synthetic reports are currently retained pending explicit cleanup approval. Automatic approval review rejected the proposed permanent deletion because creating/testing permission did not explicitly include deletion. The narrowly scoped cleanup SQL has **not** run. The only additional guard-test probe rolled back. Do not treat these labelled synthetic cases as real rescue requests.

## What remains

Automatic real-SOS enqueue, hosted AI worker/service operation and the broader live multilingual evaluation remain separate work. No additional model budget has been consumed. Notifications can be audited independently; neither these migrations nor this test proves push or in-app notification delivery.
