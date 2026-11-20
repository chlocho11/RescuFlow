begin;
insert into public.volunteer_applications(uid, profile, status, attempt_id, document_paths) values
  ('test-ack-owner', '{}', 'pending', gen_random_uuid(), '{}'),
  ('test-ack-other', '{}', 'approved', gen_random_uuid(), '{}');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"test-ack-owner","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
do $$ begin
  begin
    perform public.acknowledge_volunteer_approval('test-ack-owner');
    raise exception 'Pending Volunteer acknowledged approval';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
update public.volunteer_applications set status = 'approved' where uid = 'test-ack-owner';
set local role authenticated;
do $$
declare saved_at timestamptz;
begin
  begin
    perform public.acknowledge_volunteer_approval('test-ack-other');
    raise exception 'Volunteer acknowledged approval for another account';
  exception when insufficient_privilege then null;
  end;
  perform public.acknowledge_volunteer_approval('test-ack-owner');
  select approval_acknowledged_at into saved_at from public.volunteer_applications where uid = 'test-ack-owner';
  assert saved_at is not null, 'The owner cannot read the acknowledgement';
  perform public.acknowledge_volunteer_approval('test-ack-owner');
  assert saved_at = (select approval_acknowledged_at from public.volunteer_applications where uid = 'test-ack-owner');
  assert not exists (select 1 from public.volunteer_applications where uid = 'test-ack-other');
end $$;

reset role;
do $$ begin
  assert (select approval_acknowledged_at is null from public.volunteer_applications where uid = 'test-ack-other');
end $$;
rollback;
