begin;
insert into public.sos_reviewers(uid) values ('sos-review-test-admin');
insert into public.citizen_sos_requests(reference,uid,submission_key,original) values
 ('ae1856d2-1d01-4eac-ac85-e7a91e6fef11','sos-review-test-citizen',gen_random_uuid(),'{}'),
 ('ae1856d2-1d01-4eac-ac85-e7a91e6fef12','sos-review-test-citizen',gen_random_uuid(),'{}');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"sos-review-test-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert not public.can_review_citizen_sos();
  begin
    perform public.review_citizen_sos('ae1856d2-1d01-4eac-ac85-e7a91e6fef11','approved','');
    raise exception 'Citizen was able to review a request';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims','{"sub":"sos-review-test-admin","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert public.can_review_citizen_sos();
  assert (select count(*) from public.citizen_sos_requests where uid = 'sos-review-test-citizen') = 2;
  perform public.review_citizen_sos('ae1856d2-1d01-4eac-ac85-e7a91e6fef11','approved','');
  begin
    perform public.review_citizen_sos('ae1856d2-1d01-4eac-ac85-e7a91e6fef11','rejected','Already decided');
    raise exception 'Prior decision was overwritten';
  exception when serialization_failure then null;
  end;
  perform public.review_citizen_sos('ae1856d2-1d01-4eac-ac85-e7a91e6fef12','rejected','Fictional reason');
end $$;
select set_config('request.jwt.claims','{"sub":"sos-review-test-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
  assert (select status from public.citizen_sos_requests where reference = 'ae1856d2-1d01-4eac-ac85-e7a91e6fef11') = 'approved';
  assert (select status = 'rejected' and review_note = 'Fictional reason' and reviewed_at is not null from public.citizen_sos_requests where reference = 'ae1856d2-1d01-4eac-ac85-e7a91e6fef12');
end $$;
rollback;
