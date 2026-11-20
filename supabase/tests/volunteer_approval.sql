begin;
insert into public.volunteer_reviewers(uid) values ('vol-approval-test-admin');
insert into public.volunteer_applications(uid,profile,attempt_id,document_paths) values
 ('vol-approval-test-owner','{"fullName":"Fictional Applicant"}','37f5846e-abd4-4e8f-9fb0-d86019471814',
 '{"identity":"vol-approval-test-owner/37f5846e-abd4-4e8f-9fb0-d86019471814/identity","certificate":"vol-approval-test-owner/37f5846e-abd4-4e8f-9fb0-d86019471814/certificate"}');
insert into storage.objects(bucket_id,name) values
 ('registration-submitted','vol-approval-test-owner/37f5846e-abd4-4e8f-9fb0-d86019471814/identity'),
 ('registration-submitted','vol-approval-test-owner/37f5846e-abd4-4e8f-9fb0-d86019471814/certificate');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"vol-approval-test-owner","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert not public.can_review_volunteer_applications();
  begin
    perform public.approve_volunteer_application('vol-approval-test-owner');
    raise exception 'Applicant approved their own application';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims','{"sub":"vol-approval-test-admin","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$
declare issued text;
begin
  assert public.can_review_volunteer_applications();
  assert (select count(*) from storage.objects where bucket_id='registration-submitted' and name like 'vol-approval-test-owner/%')=2;
  issued := public.approve_volunteer_application('vol-approval-test-owner');
  assert issued like 'V-%';
  assert public.approve_volunteer_application('vol-approval-test-owner') = issued;
  assert (select status='approved' and profile->>'volunteerId'=issued from public.volunteer_applications where uid='vol-approval-test-owner');
  assert not has_table_privilege(current_user,'public.volunteer_approval_audit','SELECT');
end $$;
rollback;
