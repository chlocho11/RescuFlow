begin;
-- TEST ONLY. One assigned rescue, the mixed-language pilot example, no provider call.
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths)
  values ('question-volunteer','{}','approved',gen_random_uuid(),'{}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,original)
  values ('af000000-0000-4000-8000-000000000001','question-citizen',gen_random_uuid(),'assigned',
  '{"description":"TEST ONLY Tolong, sini habe 8ppl, tfaped water, ohe old ppl, one chidren, ijnfnronty of kk","people":6,"emergency":"Trapped by floodwater","location":{"point":{"lat":3.041582,"lng":101.442338},"confirmed":true}}');
insert into public.sos_reviewers(uid) values ('question-admin');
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
  question2 text := 'What shop or sign can you see near you?';
  actor text; key uuid := gen_random_uuid(); sent jsonb;
begin
  foreach actor in array array['question-other','question-citizen'] loop
    perform set_config('request.jwt.claims',(claims || jsonb_build_object('sub',actor))::text,true);
    begin perform public.get_mission_chat_questions(r); raise exception 'Access leaked';
      exception when insufficient_privilege then null; end;
  end loop;
  perform set_config('request.jwt.claims',(claims || '{"sub":"question-volunteer"}'::jsonb)::text,true);
  assert public.get_mission_chat_questions(r)=array[question1,question2];
  assert jsonb_array_length(public.sos_conversation(r)->'messages')=0;
  sent := public.send_sos_message(r,key,question1);
  assert sent=public.send_sos_message(r,key,question1) and sent->>'senderRole'='volunteer';
  assert public.get_mission_chat_questions(r)=array[question2];
  -- Verify an input revision hides previous suggestions before sending the second one.
end $$;
reset role;
-- The three offline scenarios use the same report and unchanged confirmed pin.
-- Other-brand and out-of-range places are excluded, duplicate place IDs collapse.
do $$ declare
  r uuid := 'af000000-0000-4000-8000-000000000001';
  a uuid := (select id from public.sos_ai_assessments where reference=r);
  claims jsonb := '{"aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}';
  input jsonb := '[{"place_id":"unrelated","brand":"Other shop","name":"Other shop","lat":3.041582,"lng":101.442338},
    {"place_id":"far","brand":"KK Mart","name":"Distant KK Mart","lat":3.091582,"lng":101.442338}]';
  branch_a jsonb := '{"place_id":"a","brand":"KK Mart","name":"KK Mart on Jalan Contoh A","lat":3.042582,"lng":101.442338}';
  branch_b jsonb := '{"place_id":"b","brand":"KK Mart","name":"KK Mart on Jalan Contoh B","lat":3.043582,"lng":101.442338}';
  expected jsonb := '[]'; prompt text; expected_state text; sent jsonb;
begin
  assert not has_function_privilege('authenticated','public.sos_kk_landmark_result(uuid)','execute');
  assert not has_table_privilege('authenticated','public.sos_landmark_snapshots','select');
  perform set_config('request.jwt.claims',(claims || '{"sub":"question-volunteer"}')::text,true);
  begin perform public.get_sos_landmark_check(r); raise exception 'Admin candidate list leaked';
    exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',(claims || '{"sub":"question-admin"}')::text,true);
  assert public.get_sos_landmark_check(r)='{"status":"unavailable","candidates":[]}'::jsonb;
  foreach expected_state in array array['none','one','multiple'] loop
    case expected_state
    when 'none' then prompt := 'What shop or sign can you see near you?';
    when 'one' then
      input := input || jsonb_build_array(branch_a,branch_a);
      expected := '[{"name":"KK Mart on Jalan Contoh A","distance_m":111}]';
      prompt := 'Are you in front of KK Mart on Jalan Contoh A?';
    else
      input := jsonb_build_array(branch_b) || input;
      expected := expected || '{"name":"KK Mart on Jalan Contoh B","distance_m":222}'::jsonb;
      prompt := 'Which street or nearby sign can you see?';
    end case;
    insert into public.sos_landmark_snapshots values (a,input)
      on conflict(assessment_id) do update set places=excluded.places;
    perform set_config('request.jwt.claims',(claims || '{"sub":"question-admin"}')::text,true);
    assert public.get_sos_landmark_check(r)=jsonb_build_object('status',expected_state,'candidates',expected);
    -- Isolate delivery for each alternative lookup on the same case.
    begin
      perform set_config('request.jwt.claims',(claims || '{"sub":"question-volunteer"}')::text,true);
      assert public.get_mission_chat_questions(r)=array[prompt];
      sent := public.send_sos_message(r,gen_random_uuid(),prompt);
      assert sent->>'text'=prompt and public.get_mission_chat_questions(r)='{}';
      perform set_config('request.jwt.claims',(claims || '{"sub":"question-citizen"}')::text,true);
      assert public.sos_conversation(r)->'messages' @> jsonb_build_array(sent);
      raise exception using errcode='T0001',message='Undo scenario send';
    exception when sqlstate 'T0001' then null; end;
  end loop;
  delete from public.sos_landmark_snapshots where assessment_id=a;
  perform set_config('request.jwt.claims',(claims || '{"sub":"question-volunteer"}')::text,true);
end $$;
savepoint before_revision;
update public.citizen_sos_requests set original=original||'{"people":8}'
 where reference='af000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin assert public.get_mission_chat_questions('af000000-0000-4000-8000-000000000001')='{}'; end $$;
rollback to before_revision;
set local role authenticated;
do $$ declare r uuid := 'af000000-0000-4000-8000-000000000001'; begin
  perform public.send_sos_message(r,gen_random_uuid(),'What shop or sign can you see near you?');
  assert public.get_mission_chat_questions(r)='{}';
  perform set_config('request.jwt.claims','{"sub":"question-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
  assert jsonb_array_length(public.sos_conversation(r)->'messages')=2;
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
