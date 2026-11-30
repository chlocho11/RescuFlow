begin;
set local lock_timeout='5s';
set local statement_timeout='60s';
-- Priority evidence and the Admin's reason stay within the private decision record.
alter table public.sos_review_decisions
  add column suggested_priority text check (suggested_priority in ('high','medium','low','unassessed')),
  add column confirmed_priority text check (confirmed_priority in ('high','medium','low','unassessed')),
  add column priority_reason text check (length(priority_reason) <= 1000);

create function public.sos_priority_snapshot(p_reference uuid)
returns table (level text, reason text) language plpgsql stable security definer set search_path='' as $$
declare
  original_emergency text;
  assessment jsonb;
  signals text[];
  decision public.sos_review_decisions%rowtype;
begin
  if not public.can_review_citizen_sos() then return; end if;
  select * into decision from public.sos_review_decisions d where d.reference=p_reference;
  if found then
    return query select coalesce(decision.confirmed_priority,'unassessed'), coalesce(decision.priority_reason,'No priority was recorded for this decision.');
    return;
  end if;
  select r.original->>'emergency' into original_emergency from public.citizen_sos_requests r where r.reference=p_reference;
  if not found then return; end if;
  if original_emergency='Trapped by floodwater' then
    return query select 'high'::text, 'The Citizen selected “Trapped by floodwater”.'::text;
    return;
  end if;
  select a.result->'assessment' into assessment
    from public.sos_ai_input_versions v
    join public.sos_ai_jobs j on j.reference=v.reference and j.input_version=v.input_version
      and j.original_hash=v.original_hash and j.state='succeeded'
    join public.sos_ai_assessments a on a.job_id=j.id and a.reference=v.reference and a.input_version=v.input_version
    where v.reference=p_reference;
  if exists (select 1 from jsonb_array_elements(assessment->'conflicts') c where c->>'field'='urgency_signal') then
    return query select 'unassessed'::text, 'The reported urgency details conflict. Review the original message.'::text;
    return;
  end if;
  select array_agg(f->>'value') into signals from jsonb_array_elements(assessment->'reported_facts') f
    where f->>'field'='urgency_signal' and f->'evidence_ids' ? 'report:description'
      and jsonb_array_length(f->'excerpts') > 0;
  if signals && array['trapped_by_floodwater','rising_water_no_exit','serious_injury','breathing_difficulty'] then
    level := 'high';
    reason := case when 'trapped_by_floodwater'=any(signals) then 'The Citizen reports being trapped by floodwater.'
      when 'rising_water_no_exit'=any(signals) then 'The Citizen reports rising water with no exit.'
      when 'serious_injury'=any(signals) then 'The Citizen reports a serious injury.'
      else 'The Citizen reports breathing difficulty.' end;
  elsif signals @> array['assistance_needed','safe_waiting_place'] then
    level := 'medium'; reason := 'The Citizen needs assistance and reports a safe place to wait.';
  elsif signals @> array['explicitly_safe','nonurgent_support'] and not ('assistance_needed'=any(signals)) then
    level := 'low'; reason := 'The Citizen reports being safe and requests nonurgent support.';
  else
    level := 'unassessed'; reason := 'The available details do not establish urgency. Review the original report.';
  end if;
  return next;
end;
$$;
revoke all on function public.sos_priority_snapshot(uuid) from public, anon, authenticated;

create function public.priority_level(public.citizen_sos_requests) returns text
language sql stable security definer set search_path='' as $$
  select level from public.sos_priority_snapshot($1.reference);
$$;
create function public.priority_reason(public.citizen_sos_requests) returns text
language sql stable security definer set search_path='' as $$
  select reason from public.sos_priority_snapshot($1.reference);
$$;
create function public.priority_order(public.citizen_sos_requests) returns integer
language sql stable security definer set search_path='' as $$
  select case when $1.status <> 'under_review' then 4 when level='high' then 0
              when level='medium' then 2 when level='low' then 3 else 1 end
  from public.sos_priority_snapshot($1.reference);
$$;
revoke all on function public.priority_level(public.citizen_sos_requests),public.priority_reason(public.citizen_sos_requests),public.priority_order(public.citizen_sos_requests) from public, anon;
grant execute on function public.priority_level(public.citizen_sos_requests),public.priority_reason(public.citizen_sos_requests),public.priority_order(public.citizen_sos_requests) to authenticated;

alter function public.review_citizen_sos(uuid,text,text) rename to apply_citizen_sos_review;
revoke all on function public.apply_citizen_sos_review(uuid,text,text) from public,anon,authenticated;

create function public.review_citizen_sos_with_priority(p_reference uuid,p_decision text,p_note text,p_priority text default null,p_priority_reason text default null)
returns void language plpgsql security definer set search_path='' as $$
declare
  suggested record;
  confirmed text;
  explanation text := nullif(btrim(p_priority_reason),'');
begin
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
  perform 1 from public.citizen_sos_requests where reference=p_reference and status='under_review' for update;
  if not found then raise exception 'Request already reviewed or unavailable. Refresh the queue.' using errcode='40001'; end if;
  if p_decision='approved' then
    select * into strict suggested from public.sos_priority_snapshot(p_reference);
    confirmed := coalesce(p_priority, suggested.level);
    if p_priority is not null and p_priority not in ('high','medium','low') or length(explanation)>1000 or
       (confirmed <> suggested.level and explanation is null) then
      raise exception 'Choose a priority and explain any change from the suggestion.' using errcode='22023';
    end if;
  end if;
  perform public.apply_citizen_sos_review(p_reference,p_decision,p_note);
  if p_decision='approved' then
    update public.sos_review_decisions set suggested_priority=suggested.level, confirmed_priority=confirmed,
      priority_reason=coalesce(explanation,suggested.reason) where reference=p_reference;
  end if;
end;
$$;
revoke all on function public.review_citizen_sos_with_priority(uuid,text,text,text,text) from public,anon;
grant execute on function public.review_citizen_sos_with_priority(uuid,text,text,text,text) to authenticated;
create function public.review_citizen_sos(p_reference uuid,p_decision text,p_note text)
returns void language sql security invoker set search_path='' as $$
  select public.review_citizen_sos_with_priority(p_reference,p_decision,p_note);
$$;
revoke all on function public.review_citizen_sos(uuid,text,text) from public,anon;
grant execute on function public.review_citizen_sos(uuid,text,text) to authenticated;
notify pgrst, 'reload schema';

insert into supabase_migrations.schema_migrations(version,name,statements) values('202611290001','sos_review_priority',array[$approved_source$begin;

-- Priority evidence and the Admin's reason stay within the private decision record.
alter table public.sos_review_decisions
  add column suggested_priority text check (suggested_priority in ('high','medium','low','unassessed')),
  add column confirmed_priority text check (confirmed_priority in ('high','medium','low','unassessed')),
  add column priority_reason text check (length(priority_reason) <= 1000);

create function public.sos_priority_snapshot(p_reference uuid)
returns table (level text, reason text) language plpgsql stable security definer set search_path='' as $$
declare
  original_emergency text;
  assessment jsonb;
  signals text[];
  decision public.sos_review_decisions%rowtype;
begin
  if not public.can_review_citizen_sos() then return; end if;
  select * into decision from public.sos_review_decisions d where d.reference=p_reference;
  if found then
    return query select coalesce(decision.confirmed_priority,'unassessed'), coalesce(decision.priority_reason,'No priority was recorded for this decision.');
    return;
  end if;
  select r.original->>'emergency' into original_emergency from public.citizen_sos_requests r where r.reference=p_reference;
  if not found then return; end if;
  if original_emergency='Trapped by floodwater' then
    return query select 'high'::text, 'The Citizen selected “Trapped by floodwater”.'::text;
    return;
  end if;
  select a.result->'assessment' into assessment
    from public.sos_ai_input_versions v
    join public.sos_ai_jobs j on j.reference=v.reference and j.input_version=v.input_version
      and j.original_hash=v.original_hash and j.state='succeeded'
    join public.sos_ai_assessments a on a.job_id=j.id and a.reference=v.reference and a.input_version=v.input_version
    where v.reference=p_reference;
  if exists (select 1 from jsonb_array_elements(assessment->'conflicts') c where c->>'field'='urgency_signal') then
    return query select 'unassessed'::text, 'The reported urgency details conflict. Review the original message.'::text;
    return;
  end if;
  select array_agg(f->>'value') into signals from jsonb_array_elements(assessment->'reported_facts') f
    where f->>'field'='urgency_signal' and f->'evidence_ids' ? 'report:description'
      and jsonb_array_length(f->'excerpts') > 0;
  if signals && array['trapped_by_floodwater','rising_water_no_exit','serious_injury','breathing_difficulty'] then
    level := 'high';
    reason := case when 'trapped_by_floodwater'=any(signals) then 'The Citizen reports being trapped by floodwater.'
      when 'rising_water_no_exit'=any(signals) then 'The Citizen reports rising water with no exit.'
      when 'serious_injury'=any(signals) then 'The Citizen reports a serious injury.'
      else 'The Citizen reports breathing difficulty.' end;
  elsif signals @> array['assistance_needed','safe_waiting_place'] then
    level := 'medium'; reason := 'The Citizen needs assistance and reports a safe place to wait.';
  elsif signals @> array['explicitly_safe','nonurgent_support'] and not ('assistance_needed'=any(signals)) then
    level := 'low'; reason := 'The Citizen reports being safe and requests nonurgent support.';
  else
    level := 'unassessed'; reason := 'The available details do not establish urgency. Review the original report.';
  end if;
  return next;
end;
$$;
revoke all on function public.sos_priority_snapshot(uuid) from public, anon, authenticated;

create function public.priority_level(public.citizen_sos_requests) returns text
language sql stable security definer set search_path='' as $$
  select level from public.sos_priority_snapshot($1.reference);
$$;
create function public.priority_reason(public.citizen_sos_requests) returns text
language sql stable security definer set search_path='' as $$
  select reason from public.sos_priority_snapshot($1.reference);
$$;
create function public.priority_order(public.citizen_sos_requests) returns integer
language sql stable security definer set search_path='' as $$
  select case when $1.status <> 'under_review' then 4 when level='high' then 0
              when level='medium' then 2 when level='low' then 3 else 1 end
  from public.sos_priority_snapshot($1.reference);
$$;
revoke all on function public.priority_level(public.citizen_sos_requests),public.priority_reason(public.citizen_sos_requests),public.priority_order(public.citizen_sos_requests) from public, anon;
grant execute on function public.priority_level(public.citizen_sos_requests),public.priority_reason(public.citizen_sos_requests),public.priority_order(public.citizen_sos_requests) to authenticated;

alter function public.review_citizen_sos(uuid,text,text) rename to apply_citizen_sos_review;
revoke all on function public.apply_citizen_sos_review(uuid,text,text) from public,anon,authenticated;

create function public.review_citizen_sos_with_priority(p_reference uuid,p_decision text,p_note text,p_priority text default null,p_priority_reason text default null)
returns void language plpgsql security definer set search_path='' as $$
declare
  suggested record;
  confirmed text;
  explanation text := nullif(btrim(p_priority_reason),'');
begin
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
  perform 1 from public.citizen_sos_requests where reference=p_reference and status='under_review' for update;
  if not found then raise exception 'Request already reviewed or unavailable. Refresh the queue.' using errcode='40001'; end if;
  if p_decision='approved' then
    select * into strict suggested from public.sos_priority_snapshot(p_reference);
    confirmed := coalesce(p_priority, suggested.level);
    if p_priority is not null and p_priority not in ('high','medium','low') or length(explanation)>1000 or
       (confirmed <> suggested.level and explanation is null) then
      raise exception 'Choose a priority and explain any change from the suggestion.' using errcode='22023';
    end if;
  end if;
  perform public.apply_citizen_sos_review(p_reference,p_decision,p_note);
  if p_decision='approved' then
    update public.sos_review_decisions set suggested_priority=suggested.level, confirmed_priority=confirmed,
      priority_reason=coalesce(explanation,suggested.reason) where reference=p_reference;
  end if;
end;
$$;
revoke all on function public.review_citizen_sos_with_priority(uuid,text,text,text,text) from public,anon;
grant execute on function public.review_citizen_sos_with_priority(uuid,text,text,text,text) to authenticated;
create function public.review_citizen_sos(p_reference uuid,p_decision text,p_note text)
returns void language sql security invoker set search_path='' as $$
  select public.review_citizen_sos_with_priority(p_reference,p_decision,p_note);
$$;
revoke all on function public.review_citizen_sos(uuid,text,text) from public,anon;
grant execute on function public.review_citizen_sos(uuid,text,text) to authenticated;
notify pgrst, 'reload schema';
commit;
$approved_source$]);
commit;
