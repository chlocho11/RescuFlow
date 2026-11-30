begin;
-- TEST ONLY synthetic rollback suite. No provider or hosted request.
do $$ begin
  assert (select not enabled from public.sos_ai_submission_settings where singleton);
  assert not has_table_privilege('authenticated','public.sos_ai_submission_settings','SELECT');
  assert not has_table_privilege('anon','public.sos_ai_submission_settings','UPDATE');
  assert has_table_privilege('service_role','public.sos_ai_submission_settings','SELECT,UPDATE');
  assert not has_function_privilege('authenticated','public.queue_saved_sos_ai(uuid)','EXECUTE');
  assert not has_function_privilege('anon','public.claim_saved_sos_ai_job()','EXECUTE');
  assert not has_function_privilege('authenticated','public.set_saved_sos_ai_evidence(uuid,uuid,jsonb)','EXECUTE');
end $$;

insert into public.citizen_sos_requests(reference,uid,submission_key,original) values
 ('b3340000-0000-4000-8000-000000000001','TEST-ONLY-submission-citizen',gen_random_uuid(),
  '{"description":"TEST ONLY explicit legacy pilot","emergency":"Evacuation help"}');
do $$ declare job uuid; begin
  assert not exists(select 1 from public.sos_ai_jobs where reference='b3340000-0000-4000-8000-000000000001');
  job:=public.enqueue_sos_ai('b3340000-0000-4000-8000-000000000001','{"items":[],"limitations":[]}');
  assert (select origin='pilot' from public.sos_ai_jobs where id=job);
end $$;
update public.sos_ai_submission_settings set enabled=true where singleton;
do $$ begin
  assert not exists(select 1 from public.sos_ai_jobs where origin='submission');
end $$;

-- Exercise the existing authenticated Citizen submit command, including its receipt retry.
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"TEST-ONLY-submission-citizen","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ declare receipt jsonb; facts jsonb := '{"description":"TEST ONLY tolng 4 ppl trapped, air lutut","people":4,"emergency":"Trapped by floodwater","waterLevel":"Knee to waist","extraHelp":["Child"],"reportedUrgency":"High","location":{"confirmed":true,"address":"TEST ONLY Klang","point":{"lat":3.04,"lng":101.45}},"contact":{"fullName":"TEST ONLY Synthetic Person","phone":"TEST ONLY contact"}}'; begin
  receipt:=public.submit_citizen_sos('TEST-ONLY-submission-citizen','b3340000-0000-4000-8000-000000000011',facts);
  assert receipt->>'reference' is not null;
  assert public.submit_citizen_sos('TEST-ONLY-submission-citizen','b3340000-0000-4000-8000-000000000011',facts)=receipt;
  begin perform public.claim_saved_sos_ai_job(); raise exception 'Citizen claimed private processing';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

do $$ declare r uuid; j jsonb; result jsonb; bundle jsonb := '{"items":[],"limitations":["TEST ONLY no monitoring"]}'; done jsonb; begin
  select reference into strict r from public.citizen_sos_requests where uid='TEST-ONLY-submission-citizen'
    and submission_key='b3340000-0000-4000-8000-000000000011';
  assert (select count(*)=1 from public.sos_ai_jobs where reference=r);
  assert public.queue_saved_sos_ai(r)=(select id from public.sos_ai_jobs where reference=r);
  assert public.claim_sos_ai_job(array[r]) is null, 'legacy pilot entry cannot claim a submission job';
  j:=public.claim_saved_sos_ai_job();
  assert j->>'request_reference'=r::text and j->>'attempts'='1' and j->>'input_version'='1';
  assert j->>'prompt_version'='sos-v2' and j->>'schema_version'='1';
  assert j->'location'->>'address'='TEST ONLY Klang' and j->>'received_at' is not null;
  assert not (j->'report' ? 'contact') and not (j->'report' ? 'location') and not (j->'report' ? 'uid');
  assert public.claim_saved_sos_ai_job() is null, 'live lease excludes second worker and pilot jobs';
  assert public.claim_sos_ai_job(array[r]) is null, 'legacy entry cannot claim an attempted submission';
  begin perform public.set_saved_sos_ai_evidence((j->>'id')::uuid,gen_random_uuid(),bundle); raise exception 'Wrong lease accepted';
  exception when sqlstate 'PT409' then null; end;
  begin perform public.set_saved_sos_ai_evidence((j->>'id')::uuid,(j->>'lease_token')::uuid,'{"items":{},"limitations":[]}'); raise exception 'Bad evidence accepted';
  exception when invalid_parameter_value then null; end;
  assert public.set_saved_sos_ai_evidence((j->>'id')::uuid,(j->>'lease_token')::uuid,bundle)=bundle;
  assert public.set_saved_sos_ai_evidence((j->>'id')::uuid,(j->>'lease_token')::uuid,bundle)=bundle;
  begin perform public.set_saved_sos_ai_evidence((j->>'id')::uuid,(j->>'lease_token')::uuid,'{"items":[],"limitations":[]}'); raise exception 'Sealed evidence changed';
  exception when sqlstate 'PT409' then null; end;
  result:=jsonb_build_object('assessment',jsonb_build_object('summary','TEST ONLY Four people report knee-level water.',
    'reported_facts','[]'::jsonb,'conflicts','[]'::jsonb,'unknowns','[]'::jsonb,'clarification_questions','[]'::jsonb,
    'context_assessment','[]'::jsonb,'resource_recommendations','[]'::jsonb,'limitations','[]'::jsonb),
    'provenance',jsonb_build_object('provider','openai','model','controlled-test','schema_version','1','prompt_version','sos-v2',
      'input_hash',repeat('a',64),'generated_at',clock_timestamp(),'duration_ms',0,'token_usage','{}'::jsonb),
    'evidence_bundle',bundle);
  done:=public.finish_sos_ai_job((j->>'id')::uuid,(j->>'lease_token')::uuid,result);
  assert done->>'state'='succeeded';
  assert public.finish_sos_ai_job((j->>'id')::uuid,(j->>'lease_token')::uuid,result)=done;
  assert (select original->>'description'='TEST ONLY tolng 4 ppl trapped, air lutut' from public.citizen_sos_requests where reference=r);
end $$;

-- The manual decision remains available before analysis and removes queued work from claims.
insert into public.sos_reviewers(uid) values('TEST-ONLY-submission-admin');
insert into public.citizen_sos_requests(reference,uid,submission_key,original) values
 ('b3340000-0000-4000-8000-000000000002','TEST-ONLY-submission-citizen',gen_random_uuid(),
  '{"description":"TEST ONLY manual review first","emergency":"Trapped by floodwater"}');
select set_config('request.jwt.claims','{"sub":"TEST-ONLY-submission-admin","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
select public.review_citizen_sos('b3340000-0000-4000-8000-000000000002','approved','TEST ONLY manual approval');
do $$ begin
  assert public.claim_saved_sos_ai_job() is null;
  assert (select state='failed' and attempts=0 from public.sos_ai_jobs where reference='b3340000-0000-4000-8000-000000000002');
end $$;

-- A changed original creates a new input version; the old result/lease is unusable.
insert into public.citizen_sos_requests(reference,uid,submission_key,original) values
 ('b3340000-0000-4000-8000-000000000003','TEST-ONLY-submission-citizen',gen_random_uuid(),'{"description":"TEST ONLY original version","people":2}');
do $$ declare first_job jsonb; next_job jsonb; begin
  first_job:=public.claim_saved_sos_ai_job();
  update public.citizen_sos_requests set original=original||'{"people":3}' where reference='b3340000-0000-4000-8000-000000000003';
  assert (select count(*)=2 from public.sos_ai_jobs where reference='b3340000-0000-4000-8000-000000000003');
  begin perform public.set_saved_sos_ai_evidence((first_job->>'id')::uuid,(first_job->>'lease_token')::uuid,'{"items":[],"limitations":[]}'); raise exception 'Old version evidence accepted';
  exception when sqlstate 'PT409' then null; end;
  next_job:=public.claim_saved_sos_ai_job();
  assert next_job->>'input_version'='2' and next_job->'report'->>'people'='3';
  update public.sos_ai_jobs set lease_until=clock_timestamp()-interval '1 second' where id=(next_job->>'id')::uuid;
  assert public.claim_sos_ai_job(array['b3340000-0000-4000-8000-000000000003'::uuid]) is null, 'legacy entry cannot retry expired submission';
  assert (select state='processing' and attempts=1 from public.sos_ai_jobs where id=(next_job->>'id')::uuid), 'legacy housekeeping does not mutate submission jobs';
  assert public.claim_saved_sos_ai_job() is null;
  assert (select state='failed' and attempts=1 and error_code='result_uncertain' from public.sos_ai_jobs where id=(next_job->>'id')::uuid);
end $$;

-- Even if the legacy failure command is called with retry=true, submission work never gets another attempt.
insert into public.citizen_sos_requests(reference,uid,submission_key,original) values
 ('b3340000-0000-4000-8000-000000000004','TEST-ONLY-submission-citizen',gen_random_uuid(),'{"description":"TEST ONLY no paid retry"}');
do $$ declare j jsonb; begin
  j:=public.claim_saved_sos_ai_job();
  perform public.fail_sos_ai_job((j->>'id')::uuid,(j->>'lease_token')::uuid,'provider_unavailable',true);
  assert public.claim_saved_sos_ai_job() is null;
  assert (select attempts=1 and state='failed' from public.sos_ai_jobs where id=(j->>'id')::uuid);
end $$;

insert into public.citizen_sos_requests(reference,uid,submission_key,original) values
 ('b3340000-0000-4000-8000-000000000005','TEST-ONLY-submission-citizen',gen_random_uuid(),'{"description":"TEST ONLY paused queued report"}');
update public.sos_ai_submission_settings set enabled=false where singleton;
do $$ begin
  assert public.claim_saved_sos_ai_job() is null;
  assert public.queue_saved_sos_ai('b3340000-0000-4000-8000-000000000005') is null;
  assert public.claim_sos_ai_job(array['b3340000-0000-4000-8000-000000000005'::uuid]) is null, 'legacy entry cannot bypass the paused submission queue';
  assert (select attempts=0 and state='queued' from public.sos_ai_jobs where reference='b3340000-0000-4000-8000-000000000005');
end $$;
rollback;
