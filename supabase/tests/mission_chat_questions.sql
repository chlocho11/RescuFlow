begin;
-- TEST ONLY. One assigned rescue, the mixed-language pilot example, no provider call.
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths)
  values ('question-volunteer','{}','approved',gen_random_uuid(),'{}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,original)
  values ('af000000-0000-4000-8000-000000000001','question-citizen',gen_random_uuid(),'assigned',
  '{"description":"TEST ONLY Tolong, sini habe 8ppl, tfaped water, ohe old ppl, one chidren, ijnfnronty of kk","people":6,"emergency":"Trapped by floodwater","location":{"point":{"lat":3.041582,"lng":101.442338},"confirmed":true}}');
insert into public.sos_mission_assignments(reference,volunteer_uid,assigned_at)
  values ('af000000-0000-4000-8000-000000000001','question-volunteer',now());
do $$ declare
  r uuid := 'af000000-0000-4000-8000-000000000001';
  job uuid; claim jsonb;
  evidence jsonb := '{"items":[],"limitations":["TEST ONLY"]}';
begin
  assert not has_function_privilege('anon','public.get_mission_chat_questions(uuid)','execute');
  job := public.enqueue_sos_ai(r,evidence);
  claim := public.claim_sos_ai_job(array[r]);
  perform public.finish_sos_ai_job(job,(claim->>'lease_token')::uuid,jsonb_build_object(
    'assessment','{"summary":"Eight people are trapped in water near KK.","reported_facts":[{"field":"people","value":"8","evidence_ids":["report:description"],"excerpts":["8ppl"]},{"field":"location_clue","value":"In front of KK","evidence_ids":["report:description"],"excerpts":["ijnfnronty of kk"]}],"conflicts":[{"field":"people","description":"8 reported, 6 selected.","evidence_ids":["report:description"],"excerpts":["8ppl"]}],"unknowns":["Full name and branch of KK.","Water depth."],"clarification_questions":[],"context_assessment":[],"resource_recommendations":[],"limitations":[]}'::jsonb,
    'provenance',jsonb_build_object('provider','openai','model','controlled-test','schema_version','1','prompt_version','sos-v2','input_hash',repeat('a',64),'evidence_ids','[]'::jsonb,'generated_at',now(),'duration_ms',0,'token_usage','{"input_tokens":null,"output_tokens":null,"total_tokens":null}'::jsonb),
    'evidence_bundle',evidence));
end $$;
set local role authenticated;
do $$ declare
  r uuid := 'af000000-0000-4000-8000-000000000001';
  claims jsonb := '{"aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}';
  question1 text := 'How many people need help right now?';
  actor text;
begin
  foreach actor in array array['question-other','question-citizen'] loop
    perform set_config('request.jwt.claims',(claims || jsonb_build_object('sub',actor))::text,true);
    begin perform public.get_mission_chat_questions(r); raise exception 'Access leaked';
      exception when insufficient_privilege then null; end;
  end loop;
  perform set_config('request.jwt.claims',(claims || '{"sub":"question-volunteer"}'::jsonb)::text,true);
  assert public.get_mission_chat_questions(r)=array[question1];
  assert jsonb_array_length(public.sos_conversation(r)->'messages')=0;
end $$;
reset role;
savepoint before_revision;
update public.citizen_sos_requests set original=original||'{"people":8}'
 where reference='af000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin assert public.get_mission_chat_questions('af000000-0000-4000-8000-000000000001')='{}'; end $$;
rollback to before_revision;
set local role authenticated;
do $$ declare
  r uuid := 'af000000-0000-4000-8000-000000000001';
  q text := 'How many people need help right now?';
  key uuid := gen_random_uuid(); sent jsonb;
begin
  assert to_regprocedure('public.get_sos_landmark_check(uuid)') is null;
  assert to_regprocedure('public.sos_kk_landmark_result(uuid)') is null;
  assert not has_table_privilege('authenticated','public.sos_landmark_snapshots','select');
  assert public.get_mission_chat_questions(r)=array[q];
  sent := public.send_sos_message(r,key,q);
  assert sent=public.send_sos_message(r,key,q) and sent->>'senderRole'='volunteer';
  assert public.get_mission_chat_questions(r)='{}';
  perform set_config('request.jwt.claims','{"sub":"question-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
  assert public.sos_conversation(r)->'messages'=jsonb_build_array(sent);
end $$;
reset role;
update public.citizen_sos_requests set status='completed' where reference='af000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
  perform set_config('request.jwt.claims','{"sub":"question-volunteer","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
  begin perform public.get_mission_chat_questions('af000000-0000-4000-8000-000000000001'); raise exception 'Completed access leaked';
    exception when insufficient_privilege then null; end;
end $$;
rollback;
