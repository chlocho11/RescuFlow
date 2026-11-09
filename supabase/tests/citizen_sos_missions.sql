begin;
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('mission-test-a','{}','approved',gen_random_uuid(),'{}'),
 ('mission-test-b','{}','approved',gen_random_uuid(),'{}'),
 ('mission-test-pending','{}','pending',gen_random_uuid(),'{}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,original) values
 ('6f81ec4f-b70f-4c05-bc9f-aa7192ecbb81','mission-test-citizen',gen_random_uuid(),'approved',
 '{"location":{"address":"Private test address","point":{"lat":3,"lng":101}},"emergency":"Medical help","people":2,"description":"Private fixture"}');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"mission-test-pending","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  begin
    perform public.volunteer_sos_missions(null);
    raise exception 'Pending volunteer saw the queue';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims','{"sub":"mission-test-a","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$
declare r constant uuid := '6f81ec4f-b70f-4c05-bc9f-aa7192ecbb81';
begin
  assert public.volunteer_sos_missions(r)->0->>'status' = 'approved';
  assert not (public.volunteer_sos_missions(r)->0 ? 'location');
  perform public.accept_sos_mission(r);
  perform public.accept_sos_mission(r);
  assert public.volunteer_sos_missions(r)->0->>'status' = 'assigned';
  assert public.volunteer_sos_missions(r)->0->'location'->>'address' = 'Private test address';
end $$;
select set_config('request.jwt.claims','{"sub":"mission-test-b","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert public.volunteer_sos_missions('6f81ec4f-b70f-4c05-bc9f-aa7192ecbb81') = '[]'::jsonb;
  begin
    perform public.accept_sos_mission('6f81ec4f-b70f-4c05-bc9f-aa7192ecbb81');
    raise exception 'Second volunteer accepted the same mission';
  exception when sqlstate 'PT409' then null;
  end;
end $$;
select set_config('request.jwt.claims','{"sub":"mission-test-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert (select status = 'assigned' and assigned_at is not null from public.citizen_sos_requests where reference = '6f81ec4f-b70f-4c05-bc9f-aa7192ecbb81');
  assert not has_table_privilege(current_user, 'public.sos_mission_assignments', 'SELECT');
end $$;
rollback;
