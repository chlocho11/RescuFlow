# Notification sender repair — 19 December 2026

Cause: claim_citizen_weather_push_batch selected weather_delivery_id in its due
CTE but joined due.id. The renamed-column SQLSTATE42703 caused citizen-push to
return503 before shared deliveries could run.

Deployed only guarded migration202612190003_weather_push_claim_column from
commit29dce6f on main. One CTE reference corrected; function source hash checked,
other public routines, ACL/owner/security/search_path and migration history
preserved transactionally. No Edge/Hosting/AI deployment or schedule change.

Verification: disposable PostgreSQL reproduced42703 before the correction and
passed after it, including unchanged returned contract, claim cooldown,
deduplication and security metadata. Existing32 sender/worker tests passed.
Normal scheduled citizen-push returned204 at2026-12-19T10:04:02.560Z. Saved
post-fix provider acknowledgements:2 official-weather,2 flood-risk and4
rain-forecast deliveries. Eligible shared and valid official-weather pending
counts were zero at10:04:35Z. No extra synthetic alert, forced retry, fabricated
reading, SOS submission or paid AI call. Expired/superseded alerts were not forced
through eligibility checks. Provider acceptance is verified; physical device
notification display is not independently observed.
