select jsonb_agg(jsonb_build_object('reference',r.reference,'status',r.status,'suggested',d.suggested_priority,'confirmed',d.confirmed_priority,'reason',d.priority_reason,'reviewer_recorded',d.reviewer_uid is not null,'reviewed_at',d.reviewed_at,'assessment_count',(select count(*) from public.sos_ai_assessments a where a.reference=r.reference))) as decisions
from public.citizen_sos_requests r left join public.sos_review_decisions d using(reference)
where r.uid='TEST-ONLY-HOSTED-AI-20261130' and r.reference in ('815273f7-0886-4158-9fcf-e22ececbcf63','0149500c-e922-47dc-8f3a-3e5ebd65d0b2');
