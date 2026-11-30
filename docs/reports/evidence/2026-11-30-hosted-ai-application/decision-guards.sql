-- Controlled database checks using the reviewer from the actual browser decision.
-- This is not a second Firebase authentication test. No writes survive rollback.
begin;
do $guards$
declare actor text; probe uuid := gen_random_uuid(); denied boolean := false;
begin
  select reviewer_uid into strict actor from public.sos_review_decisions
    where reference='815273f7-0886-4158-9fcf-e22ececbcf63';
  insert into public.citizen_sos_requests(reference,uid,submission_key,original)
    values(probe,'TEST-ONLY-HOSTED-AI-20261130',gen_random_uuid(),
      '{"description":"TEST ONLY rollback priority guard","emergency":"Trapped by floodwater"}');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'aud','rescuflow',
    'iss','https://securetoken.google.com/rescuflow','email_verified',true)::text,true);
  perform set_config('role','authenticated',true);
  begin
    perform public.review_citizen_sos_with_priority(probe,'approved','','medium',' ');
  exception when invalid_parameter_value then denied:=true; end;
  if not denied then raise exception 'Blank override was not rejected'; end if;
  if not exists(select 1 from public.citizen_sos_requests where reference=probe and status='under_review') then
    raise exception 'Blank override changed the report'; end if;
  denied:=false;
  begin
    perform public.review_citizen_sos_with_priority('815273f7-0886-4158-9fcf-e22ececbcf63','approved','','low','TEST ONLY duplicate');
  exception when serialization_failure then denied:=true; end;
  if not denied then raise exception 'Repeated decision was not rejected'; end if;
end $guards$;
rollback;
select 'PASS: blank override rejected; pending status preserved; repeated decision rejected; probe rolled back' as result;
