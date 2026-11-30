select r.reference,r.status,j.state as ai_state,j.attempts,j.error_code,
 d.confirmed_priority,(d.reviewer_uid is not null) as reviewer_recorded,
 a.result#>>'{assessment,summary}' as cleaned_message,
 a.result#>>'{provenance,model}' as model,
 a.result#>>'{provenance,extraction_contract}' as extraction_contract,
 (select enabled from public.sos_ai_submission_settings where singleton) as intake_enabled,
 (select count(*) from public.sos_ai_assessments x where x.reference=r.reference) as saved_assessment_count
from public.citizen_sos_requests r join public.sos_ai_jobs j on j.reference=r.reference
left join public.sos_review_decisions d on d.reference=r.reference
left join public.sos_ai_assessments a on a.job_id=j.id
where r.reference='f081b40d-c190-41c0-9a4d-c765900dcde0';
