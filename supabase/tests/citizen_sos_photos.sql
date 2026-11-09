begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"sos-photo-test","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
do $$
declare
  facts constant jsonb := '{"location":{"point":{"lat":3,"lng":101},"confirmed":true,"address":""},"emergency":"Medical help","waterLevel":"Not sure","reportedUrgency":"","people":1,"extraHelp":[],"description":"Fictional photo test"}';
  photos constant jsonb := '[{"name":"fixture.png","mime":"image/png","base64":"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aVXsAAAAASUVORK5CYII="}]';
  attempt uuid := gen_random_uuid();
  receipt jsonb;
begin
  receipt := public.submit_citizen_sos('sos-photo-test', attempt, facts, photos);
  assert public.submit_citizen_sos('sos-photo-test', attempt, facts, photos) = receipt;
  assert (select count(*) from public.citizen_sos_photos where reference = (receipt->>'reference')::uuid) = 1;
  assert (select base64 from public.citizen_sos_photos where reference = (receipt->>'reference')::uuid) = photos->0->>'base64';
  begin
    perform public.submit_citizen_sos('sos-photo-test', attempt, facts, '[]');
    raise exception 'Changed photo retry accepted';
  exception when unique_violation then null;
  end;
  begin
    perform public.submit_citizen_sos('sos-photo-test', gen_random_uuid(), facts, '[{"name":"bad.png","mime":"image/png","base64":"aGVsbG8="}]');
    raise exception 'Spoofed photo accepted';
  exception when invalid_parameter_value then null;
  end;
  assert (select count(*) from public.citizen_sos_requests where uid = 'sos-photo-test') = 1;
  assert not has_table_privilege('anon', 'public.citizen_sos_photos', 'SELECT');
  assert not has_table_privilege(current_user, 'public.citizen_sos_photos', 'INSERT,UPDATE,DELETE');
  perform set_config('request.jwt.claims', '{"sub":"sos-photo-other","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
  assert (select count(*) from public.citizen_sos_photos where reference = (receipt->>'reference')::uuid) = 0;
end $$;
rollback;
