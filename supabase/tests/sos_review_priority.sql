begin;
-- Synthetic rollback-only review queue; no provider calls.
insert into public.sos_reviewers values ('priority-test-admin');
insert into public.citizen_sos_requests(reference,uid,submission_key,original)
select ('b9900000-0000-4000-8000-00000000000'||n)::uuid,'priority-test-citizen',gen_random_uuid(),
  jsonb_build_object('description','TEST ONLY review queue',
    'emergency',case n when 1 then 'Trapped by floodwater' else 'Evacuation help' end)
from generate_series(1,7) n;

with jobs as (
  insert into public.sos_ai_jobs(reference,input_version,original_hash,report,evidence_bundle,state)
  select reference,input_version,original_hash,'{}','{}','succeeded' from public.sos_ai_input_versions
  where reference::text like 'b9900000-%'
  returning *
)
insert into public.sos_ai_assessments(job_id,reference,input_version,result)
select id,reference,input_version,jsonb_build_object('assessment',jsonb_build_object(
  'reported_facts',coalesce((select jsonb_agg(jsonb_build_object('field','urgency_signal','value',s,
    'evidence_ids',array['report:description'],'excerpts',array['TEST ONLY review queue']))
    from unnest(case right(reference::text,1)
      when '3' then array['safe_waiting_place','assistance_needed']
      when '4' then array['explicitly_safe','nonurgent_support']
      when '5' then array['trapped_by_floodwater']
      when '6' then array['serious_injury','safe_waiting_place']
      when '7' then array['trapped_by_floodwater']
      else array[]::text[] end) s),'[]'),
  'conflicts',case right(reference::text,1) when '7' then '[{"field":"urgency_signal"}]'::jsonb else '[]' end))
from jobs;
update public.citizen_sos_requests set original=original||'{"people":8}' where reference='b9900000-0000-4000-8000-000000000005';

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"priority-test-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert (select count(priority_level(r))+count(priority_reason(r))+count(priority_order(r))=0 from public.citizen_sos_requests r where r.uid='priority-test-citizen');
  begin perform public.review_citizen_sos_with_priority('b9900000-0000-4000-8000-000000000001','approved','','low','TEST ONLY');
    raise exception 'Citizen changed priority'; exception when insufficient_privilege then null; end;
  assert not has_table_privilege('authenticated','public.sos_review_decisions','SELECT');
end $$;
select set_config('request.jwt.claims','{"sub":"priority-test-admin","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ declare r uuid := 'b9900000-0000-4000-8000-000000000001'; begin
  assert (select array_agg(priority_level(q) order by q.reference) from public.citizen_sos_requests q
    where q.uid='priority-test-citizen')=array['high','unassessed','medium','low','unassessed','high','unassessed'];
  assert (select array_agg(level order by pos) from (
    select priority_level(q) level,priority_order(q) pos from public.citizen_sos_requests q where uid='priority-test-citizen'
    order by priority_order(q),q.received_at,q.reference limit 3) picked)=array['high','high','unassessed'];
  begin perform public.review_citizen_sos_with_priority(r,'approved','','medium',' ');
    raise exception 'Missing override reason passed'; exception when invalid_parameter_value then null; end;
  assert (select status='under_review' from public.citizen_sos_requests where reference=r);
  perform public.review_citizen_sos_with_priority(r,'approved','','medium','TEST ONLY updated circumstances');
  assert (select priority_level(q)='medium' and priority_reason(q)='TEST ONLY updated circumstances' and priority_order(q)=4
    from public.citizen_sos_requests q where reference=r);
  begin perform public.review_citizen_sos_with_priority(r,'approved','','high',null);
    raise exception 'Duplicate decision accepted'; exception when serialization_failure then null; end;
  perform public.review_citizen_sos('b9900000-0000-4000-8000-000000000002','approved','');
end $$;
reset role;
do $$ begin
  assert (select suggested_priority='high' and confirmed_priority='medium' and reviewer_uid='priority-test-admin'
    and reviewed_at is not null from public.sos_review_decisions where reference='b9900000-0000-4000-8000-000000000001');
  assert (select confirmed_priority='unassessed' from public.sos_review_decisions where reference='b9900000-0000-4000-8000-000000000002');
end $$;
rollback;
