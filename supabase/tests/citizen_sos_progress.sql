begin;
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('progress-assignee','{}','approved',gen_random_uuid(),'{}'),
 ('progress-other','{}','approved',gen_random_uuid(),'{}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,original) values
 ('343381f9-00e2-4ff1-a855-02c0aacebcb7','progress-citizen',gen_random_uuid(),'approved','{"emergency":"Medical help","people":1}');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"progress-assignee","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
select public.accept_sos_mission('343381f9-00e2-4ff1-a855-02c0aacebcb7');
select set_config('request.jwt.claims','{"sub":"progress-other","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  begin
    perform public.update_sos_mission_progress('343381f9-00e2-4ff1-a855-02c0aacebcb7','en_route');
    raise exception 'Unassigned Volunteer changed progress';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims','{"sub":"progress-assignee","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$
declare r constant uuid := '343381f9-00e2-4ff1-a855-02c0aacebcb7';
  volunteer_claims text := current_setting('request.jwt.claims');
  stage text;
begin
  begin
    perform public.update_sos_mission_progress(r,'completed');
    raise exception 'Skipped progress stages';
  exception when sqlstate 'PT409' then null;
  end;
  foreach stage in array array['en_route','assistance_in_progress','completed'] loop
    perform public.update_sos_mission_progress(r, stage);
    perform public.update_sos_mission_progress(r, stage);
    assert public.volunteer_sos_missions(r)->0->>'status' = stage;
    perform set_config('request.jwt.claims', (volunteer_claims::jsonb || '{"sub":"progress-citizen"}')::text, true);
    assert (select status = stage and mission_progress->>stage is not null
      from public.citizen_sos_requests where reference = r);
    perform set_config('request.jwt.claims', volunteer_claims, true);
  end loop;
  begin
    perform public.update_sos_mission_progress(r,'en_route');
    raise exception 'Completed mission reopened';
  exception when sqlstate 'PT409' then null;
  end;
end $$;
select set_config('request.jwt.claims','{"sub":"progress-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert (select status='completed'
    and mission_progress ?& array['en_route','assistance_in_progress','completed']
    from public.citizen_sos_requests where reference='343381f9-00e2-4ff1-a855-02c0aacebcb7');
end $$;
rollback;
