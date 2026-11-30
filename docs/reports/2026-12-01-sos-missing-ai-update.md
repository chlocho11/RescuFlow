# Saved SOS without an AI result — 1 December 2026

## Observed outcome

The owner's 05:59 MYT submission was durably saved, remains under review, and reached the hosted worker once. Its AI job ended `failed / invalid_output`; no assessment was saved. This was not an unsaved SOS or a disconnected Cloud Run trigger. The original and manual Admin review remain available.

The failed provider response is not retained, so its exact offending output cannot be replayed or attributed conclusively. A source-shaped synthetic regression independently reproduced a validator defect: attached `no42` was not recognised as a numeric identifier, so a faithful cleanup to `No. 42` was rejected as an invented number. The real SOS text/contact/location are not copied into fixtures or this report.

## Backend correction

- Recognise supported number/unit/lot identifiers, including attached digits.
- Reject using identifier-only numbers as victim counts, including a count invented only in the cleaned message. Explicitly reported people counts still work when they happen to equal an identifier.
- Clarify the model instructions: address numbers are identifiers, and qualitative water descriptions do not establish a precise body-height depth.
- Preserve message-only extraction and the app's comparison with form selections. A synthetic saved request keeps three selected people separate from house 42 and preserves `not high` without manufacturing an ankle-depth claim from the message.

Verification: the reproduction failed before the fix; all **289 offline AI tests passed** after the fix, including identifier variants, unsupported changes/counts and the saved-request adapter. Rebuilt cloud image imports and identifier checks passed without a provider call.

Deployed only the image of the existing approved Cloud Run service. Ready revision: `rescuflow-sos-ai-00003-mbs`; image digest `sha256:2ee5a650abc6a5e877aaef7986aa4345856136ab6d4338541e436f606456aebf`. Latest-created and latest-ready match; service health returns `configuration_ready`. Existing scaling remains min 0 / max 1. No migration, credential, permission or allowance changes.

Hosted budget after verification: two attempts; US$0.00196275 committed; US$1 / 100 calls / 28 January 2027 23:59 MYT limit unchanged. **No new paid call or retry was performed.** The failed submission remains failed; no offline answer was inserted as a live AI result. Future model responses still undergo validation; this fix is not a guarantee that every response passes.
