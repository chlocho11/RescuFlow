begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"sos-test-owner","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
do $$
declare
  attempt constant uuid := '482ef014-fabe-4904-8822-9cc50775174f';
  facts constant jsonb := '{"location":{"point":{"lat":3.04,"lng":101.45},"confirmed":true,"address":"Fictional test location"},"emergency":"Medical help","waterLevel":"Not sure","reportedUrgency":"","people":2,"extraHelp":[],"description":"Fictional test only"}';
  receipt jsonb;
begin
  receipt := public.submit_citizen_sos('sos-test-owner', attempt, facts);
  assert receipt->>'reference' is not null and receipt->>'receivedAt' is not null;
  assert public.submit_citizen_sos('sos-test-owner', attempt, facts) = receipt;
  assert (select count(*) from public.citizen_sos_requests where uid = 'sos-test-owner') = 1;
  assert (select original from public.citizen_sos_requests where uid = 'sos-test-owner') = facts;
  begin
    perform public.submit_citizen_sos('sos-test-owner', attempt, facts || '{"people":3}');
    raise exception 'Changed retry payload accepted';
  exception when unique_violation then null;
  end;
  begin
    perform public.submit_citizen_sos('sos-test-owner', gen_random_uuid(), facts || '{"people":0}');
    raise exception 'Invalid people count accepted';
  exception when invalid_parameter_value then null;
  end;
  assert not has_table_privilege(current_user, 'public.citizen_sos_requests', 'INSERT,UPDATE,DELETE');
  assert not has_function_privilege('anon', 'public.submit_citizen_sos(text,uuid,jsonb)', 'EXECUTE');
  perform set_config('request.jwt.claims', '{"sub":"sos-test-other","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
  assert (select count(*) from public.citizen_sos_requests where uid = 'sos-test-owner') = 0;
  begin
    perform public.submit_citizen_sos('sos-test-owner', attempt, facts);
    raise exception 'Wrong owner accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', '{"sub":"sos-test-owner","role":"authenticated","aud":"wrong","iss":"https://securetoken.google.com/wrong","email_verified":true}', true);
  assert (select count(*) from public.citizen_sos_requests) = 0;
  begin
    perform public.submit_citizen_sos('sos-test-owner', attempt, facts);
    raise exception 'Wrong Firebase project accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', '{"sub":"sos-test-owner","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":false}', true);
  assert (select count(*) from public.citizen_sos_requests) = 0;
end $$;
rollback;
