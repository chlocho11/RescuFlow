begin;
insert into public.citizen_sos_requests(reference, uid, submission_key, original)
values ('a17fe217-ea89-460a-a830-a9864210f702', 'push-citizen', gen_random_uuid(), '{}');
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"push-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
do $$ begin
  assert public.set_citizen_push_device('push-citizen', 'https://fcm.googleapis.com/fcm/send/test-owner', repeat('a',87), repeat('b',22), true);
  assert not has_table_privilege('authenticated','public.citizen_push_devices','SELECT');
  assert not has_function_privilege('authenticated','public.claim_citizen_push_batch()','EXECUTE');
  begin
    perform public.set_citizen_push_device('push-other', 'https://fcm.googleapis.com/fcm/send/test-owner', repeat('a',87), repeat('b',22), true);
    raise exception 'Accepted wrong account';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims',
  '{"sub":"push-other","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
do $$ begin
  assert public.set_citizen_push_device('push-other', 'https://fcm.googleapis.com/fcm/send/test-other', repeat('a',87), repeat('b',22), true);
end $$;
reset role;
do $$
declare
  stage text;
  request_id constant uuid := 'a17fe217-ea89-460a-a830-a9864210f702';
begin
  foreach stage in array array['approved','assigned','en_route','assistance_in_progress','completed'] loop
    update public.citizen_sos_requests set status = stage where reference = request_id;
    update public.citizen_sos_requests set status = stage where reference = request_id;
    assert (select count(*) from public.citizen_push_queue where status = stage) = 1;
  end loop;
  assert not exists (select 1 from public.citizen_push_queue q join public.citizen_push_devices d on d.id=q.device_id where d.uid <> 'push-citizen');
  assert (select count(*) from public.claim_citizen_push_batch()) = 5;
  assert (select count(*) from public.claim_citizen_push_batch()) = 0;
end $$;
rollback;
