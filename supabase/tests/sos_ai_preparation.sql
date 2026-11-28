begin;
-- TEST ONLY canonical preparation projection. No OpenAI calls; every write rolls back.
insert into public.sos_reviewers(uid) values ('prep-test-admin');
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('prep-test-assignee','{}','approved',gen_random_uuid(),'{}'),
 ('prep-test-other','{}','approved',gen_random_uuid(),'{}'),
 ('prep-test-pending','{}','pending',gen_random_uuid(),'{}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,original) values
 ('a3000000-0000-4000-8000-000000000001','prep-test-citizen',gen_random_uuid(),'assigned',
 '{"description":"TEST ONLY 2 people need evacuation","people":2,"extraHelp":[],"emergency":"Evacuation help"}');
insert into public.sos_mission_assignments(reference,volunteer_uid,assigned_at) values
 ('a3000000-0000-4000-8000-000000000001','prep-test-assignee',clock_timestamp());
do $$ declare job uuid; claim jsonb; begin
 job := public.enqueue_sos_ai('a3000000-0000-4000-8000-000000000001','{"items":[],"limitations":["TEST ONLY monitoring context unavailable"]}');
 claim := public.claim_sos_ai_job(array['a3000000-0000-4000-8000-000000000001'::uuid]);
 perform public.finish_sos_ai_job(job,(claim->>'lease_token')::uuid,jsonb_build_object(
  'assessment','{"summary":"TEST ONLY 2 people need evacuation","reported_facts":[{"field":"people","value":"2","evidence_ids":["report:description"],"excerpts":["2 people"]}],"conflicts":[],"unknowns":["Current local conditions"],"clarification_questions":[],"context_assessment":[],"resource_recommendations":[{"resource":"Evacuation transport","reason":"TEST ONLY reported need for evacuation.","evidence_ids":["report:description"],"excerpts":["need evacuation"],"confirmation_needed":true}],"limitations":["TEST ONLY availability must be confirmed"]}'::jsonb,
  'provenance',jsonb_build_object('provider','openai','model','controlled-test-not-real-AI','schema_version','1','prompt_version','sos-v2','input_hash',repeat('a',64),'evidence_ids','[]'::jsonb,'generated_at',clock_timestamp(),'duration_ms',0,'token_usage','{"input_tokens":null,"output_tokens":null,"total_tokens":null}'::jsonb),
  'evidence_bundle','{"items":[],"limitations":["TEST ONLY monitoring context unavailable"]}'::jsonb));
end $$;
set local role authenticated;
do $$ declare actor text; projection jsonb; a uuid; begin
 foreach actor in array array['prep-test-other','prep-test-pending','prep-test-citizen'] loop
  perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'aud','rescuflow','iss','https://securetoken.google.com/rescuflow','email_verified',true)::text,true);
  begin perform public.get_mission_ai_resources('a3000000-0000-4000-8000-000000000001');
   raise exception 'Preparation leaked to an ineligible or unassigned account'; exception when insufficient_privilege then null; end;
 end loop;
 perform set_config('request.jwt.claims','{"sub":"prep-test-assignee","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 assert public.get_mission_ai_resources('a3000000-0000-4000-8000-000000000001')->>'state'='unavailable', 'unreviewed is suppressed';
 perform set_config('request.jwt.claims','{"sub":"prep-test-admin","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 a := (public.get_sos_ai_assessment('a3000000-0000-4000-8000-000000000001')->>'assessment_id')::uuid;
 perform public.review_sos_ai_resources(a,'TEST ONLY review for preparation UI contract');
 perform set_config('request.jwt.claims','{"sub":"prep-test-assignee","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 projection := public.get_mission_ai_resources('a3000000-0000-4000-8000-000000000001');
 assert projection->>'state'='succeeded' and projection->'resources'->0->>'resource'='Evacuation transport';
 assert projection->'resources'->0->'confirmation_needed'='true'::jsonb;
 assert projection->>'reviewed_at' is not null and projection->>'generated_at' is not null;
 assert not (projection ? 'assessment') and not (projection ? 'provenance') and not (projection ? 'report'), 'private Admin payload is not returned';
end $$;
reset role;
update public.citizen_sos_requests set status='completed' where reference='a3000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
 assert public.get_mission_ai_resources('a3000000-0000-4000-8000-000000000001')->>'state'='succeeded', 'completed assigned history remains available';
end $$;
reset role;
update public.citizen_sos_requests set original=original||'{"people":3}' where reference='a3000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
 assert public.get_mission_ai_resources('a3000000-0000-4000-8000-000000000001')->>'state'='unavailable', 'new input version never inherits old review';
end $$;
reset role;
rollback;
