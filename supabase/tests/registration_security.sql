begin;
insert into public.citizen_profiles(uid, profile) values
('smoke-sql-owner', '{"fullName":"Fictional SQL Fixture","phone":"+60123456789","icNumber":"000101010001"}');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"smoke-sql-owner","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
do $$ begin
  assert (select count(*) from public.citizen_profiles) = 1, 'Owner read failed';
  assert not has_function_privilege(current_user, 'public.registration_acquire(text,uuid)', 'EXECUTE'), 'Client can acquire server lease';
  begin
    update public.citizen_profiles set profile = '{}';
    raise exception 'Client write unexpectedly allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"smoke-sql-other","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}', true);
do $$ begin assert (select count(*) from public.citizen_profiles) = 0, 'Cross-user read allowed'; end $$;
select set_config('request.jwt.claims', '{"sub":"smoke-sql-owner","role":"authenticated","aud":"wrong-project","iss":"https://securetoken.google.com/wrong-project","email_verified":true}', true);
do $$ begin assert (select count(*) from public.citizen_profiles) = 0, 'Wrong-project read allowed'; end $$;
select set_config('request.jwt.claims', '{"sub":"smoke-sql-owner","role":"authenticated","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":false}', true);
do $$ begin assert (select count(*) from public.citizen_profiles) = 0, 'Unverified read allowed'; end $$;
rollback;
