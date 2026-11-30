-- Only the two disposable synthetic reports created for this acceptance run.
begin;
do $cleanup$
declare deleted integer;
begin
  if exists(select 1 from public.sos_mission_assignments where reference in
    ('815273f7-0886-4158-9fcf-e22ececbcf63','0149500c-e922-47dc-8f3a-3e5ebd65d0b2')) then
    raise exception 'Unexpected assignment: stop cleanup and inspect';
  end if;
  delete from public.citizen_sos_requests where uid='TEST-ONLY-HOSTED-AI-20261130'
    and original->>'description' like 'TEST ONLY%'
    and reference in ('815273f7-0886-4158-9fcf-e22ececbcf63','0149500c-e922-47dc-8f3a-3e5ebd65d0b2');
  get diagnostics deleted = row_count;
  if deleted<>2 then raise exception 'Expected exactly two owned synthetic reports, got %',deleted; end if;
end $cleanup$;
commit;
select (select count(*) from public.citizen_sos_requests where uid='TEST-ONLY-HOSTED-AI-20261130') as remaining_test_reports,
 (select count(*) from public.sos_ai_jobs where reference in ('815273f7-0886-4158-9fcf-e22ececbcf63','0149500c-e922-47dc-8f3a-3e5ebd65d0b2')) as remaining_test_jobs,
 (select count(*) from public.sos_ai_assessments where reference in ('815273f7-0886-4158-9fcf-e22ececbcf63','0149500c-e922-47dc-8f3a-3e5ebd65d0b2')) as remaining_test_assessments,
 (select count(*) from public.sos_review_decisions where reference in ('815273f7-0886-4158-9fcf-e22ececbcf63','0149500c-e922-47dc-8f3a-3e5ebd65d0b2')) as remaining_test_decisions;
