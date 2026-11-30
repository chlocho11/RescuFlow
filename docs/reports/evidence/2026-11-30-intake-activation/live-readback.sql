select r.reference,r.status,j.state as ai_state,j.attempts,j.error_code,
 d.confirmed_priority,(d.reviewer_uid is not null) as reviewer_recorded,
 (select enabled from public.sos_ai_submission_settings where singleton) as intake_enabled,
 (select count(*) from public.sos_ai_assessments a where a.reference=r.reference) as saved_assessment_count,
 (select count(*) from supabase_migrations.schema_migrations) as migration_count
from public.citizen_sos_requests r join public.sos_ai_jobs j on j.reference=r.reference
left join public.sos_review_decisions d on d.reference=r.reference
where r.reference='c3e29e38-dcd0-4833-ab17-21ab4fb890a3';
