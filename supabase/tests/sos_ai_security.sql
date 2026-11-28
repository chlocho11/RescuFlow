begin;
-- TEST ONLY records and claims; all writes rollback.
do $$ declare t text; begin
 foreach t in array array['sos_ai_jobs','sos_ai_assessments','sos_ai_resource_reviews','sos_ai_input_versions','area_ai_briefings'] loop
  assert not has_table_privilege('authenticated','public.'||t,'SELECT');
  assert not has_table_privilege('authenticated','public.'||t,'INSERT');
  assert not has_table_privilege('anon','public.'||t,'SELECT');
 end loop;
 assert not has_function_privilege('anon','public.get_sos_ai_assessment(uuid)','EXECUTE');
 assert not has_function_privilege('authenticated','public.claim_sos_ai_job(uuid[])','EXECUTE');
 assert not has_function_privilege('authenticated','public.enqueue_sos_ai(uuid,jsonb)','EXECUTE');
end $$;
insert into public.area_ai_briefings(area_id,area_label,audience,payload,generated_at,valid_until) values
 ('TEST ONLY district','TEST ONLY area','admin','{"summary":"TEST ONLY private operational summary","counts":{"total":1},"input_window":{"from":"2026-11-23T00:00:00Z","to":"2026-11-24T00:00:00Z"},"outstanding_needs":[],"monitoring_context":[],"limitations":[],"hidden_private_field":"MUST NOT LEAK"}',now(),now()+interval '15 minutes'),
 ('TEST ONLY district','TEST ONLY area','volunteer','{"summary":"TEST ONLY aggregate public-safe briefing","counts":{"total":1},"input_window":{"from":"2026-11-23T00:00:00Z","to":"2026-11-24T00:00:00Z"},"outstanding_needs":[],"monitoring_context":[],"limitations":[],"hidden_private_field":"MUST NOT LEAK"}',now(),now()+interval '15 minutes');
insert into public.sos_reviewers(uid) values ('ai-test-reviewer');
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('ai-test-assignee','{}','approved',gen_random_uuid(),'{}'),('ai-test-other','{}','approved',gen_random_uuid(),'{}'),('ai-test-pending','{}','pending',gen_random_uuid(),'{}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,original) values
 ('a2000000-0000-4000-8000-000000000001','ai-test-citizen',gen_random_uuid(),'assigned','{"description":"TEST ONLY need evacuation","people":2}');
insert into public.sos_mission_assignments(reference,volunteer_uid,assigned_at) values ('a2000000-0000-4000-8000-000000000001','ai-test-assignee',now());
do $$ declare j jsonb; a uuid; begin
 a := public.enqueue_sos_ai('a2000000-0000-4000-8000-000000000001','{"items":[],"limitations":[]}'); j := public.claim_sos_ai_job(array['a2000000-0000-4000-8000-000000000001'::uuid]);
 perform public.finish_sos_ai_job(a,(j->>'lease_token')::uuid,jsonb_build_object('assessment','{"summary":"TEST ONLY summary","reported_facts":[],"conflicts":[],"unknowns":[],"clarification_questions":[],"context_assessment":[],"resource_recommendations":[{"resource":"flotation device","reason":"Reported evacuation need","evidence_ids":["report:description"],"excerpts":["need evacuation"],"confirmation_needed":true}],"limitations":[]}'::jsonb,'provenance',jsonb_build_object('provider','openai','model','controlled-test','schema_version','1','prompt_version','sos-v2','input_hash',repeat('a',64),'evidence_ids',jsonb_build_array('report:description'),'generated_at',clock_timestamp(),'duration_ms',1,'token_usage','{}'::jsonb),'evidence_bundle','{"items":[],"limitations":[]}'::jsonb));
end $$;
set local role authenticated;
do $$ declare actor text; r uuid := 'a2000000-0000-4000-8000-000000000001'; v jsonb; assessment uuid; begin
 foreach actor in array array['ai-test-citizen','ai-test-assignee','ai-test-other','ai-test-pending','unknown'] loop
  perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'aud','rescuflow','iss','https://securetoken.google.com/rescuflow','email_verified',true)::text,true);
  begin perform public.get_sos_ai_assessment(r); raise exception 'Private assessment leaked'; exception when insufficient_privilege then null; end;
  begin perform public.review_sos_ai_resources(gen_random_uuid(),'ok'); raise exception 'Review forged'; exception when insufficient_privilege then null; end;
  begin perform public.get_area_ai_briefing('TEST ONLY district','admin'); raise exception 'Admin area leaked'; exception when insufficient_privilege then null; end;
  if actor in ('ai-test-assignee','ai-test-other') then
   v := public.get_area_ai_briefing('TEST ONLY district','volunteer');
   assert v->>'summary'='TEST ONLY aggregate public-safe briefing';
   assert not (v ? 'hidden_private_field');
  else
   begin perform public.get_area_ai_briefing('TEST ONLY district','volunteer'); raise exception 'Area eligibility bypassed'; exception when insufficient_privilege then null; end;
  end if;
  if actor <> 'ai-test-assignee' then
   begin perform public.get_mission_ai_resources(r); raise exception 'Resources leaked'; exception when insufficient_privilege then null; end;
  else assert public.get_mission_ai_resources(r)->>'state'='unavailable'; end if;
 end loop;
 perform set_config('request.jwt.claims','{"sub":"ai-test-reviewer","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 v := public.get_sos_ai_assessment(r); assert v->>'state'='succeeded'; assert not (v->>'resources_reviewed')::boolean;
 assert public.get_area_ai_briefing('TEST ONLY district','admin')->>'summary'='TEST ONLY private operational summary';
 assert public.get_area_ai_briefing('missing','admin')->>'state'='unavailable';
 assessment := (v->>'assessment_id')::uuid;
 assert public.review_sos_ai_resources(assessment,'TEST ONLY reviewed suggestions')->>'resources_reviewed'='true';
 assert public.get_sos_ai_assessment(r)->>'resources_reviewed'='true';
 perform set_config('request.jwt.claims','{"sub":"ai-test-assignee","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 v := public.get_mission_ai_resources(r); assert v->>'state'='succeeded'; assert jsonb_array_length(v->'resources')=1;
 assert not (v ? 'assessment') and not (v ? 'summary') and not (v ? 'evidence_bundle');
 perform set_config('request.jwt.claims','{"sub":"ai-test-reviewer","aud":"wrong","iss":"wrong","email_verified":true}',true);
 begin perform public.get_sos_ai_assessment(r); raise exception 'Invalid claims allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update public.volunteer_applications set status='rejected' where uid='ai-test-assignee';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ai-test-assignee","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
 begin perform public.get_mission_ai_resources('a2000000-0000-4000-8000-000000000001'); raise exception 'Revoked eligibility bypassed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update public.volunteer_applications set status='approved' where uid='ai-test-assignee';
update public.citizen_sos_requests set original=original||'{"people":3}' where reference='a2000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ai-test-assignee","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin assert public.get_mission_ai_resources('a2000000-0000-4000-8000-000000000001')->>'state'='unavailable'; end $$;
reset role;
rollback;
