begin;
set local lock_timeout='5s';
set local statement_timeout='60s';
-- Durable intake only. Activation and provider spending are separate approvals.
create table public.sos_ai_submission_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into public.sos_ai_submission_settings(singleton,enabled) values(true,false);
alter table public.sos_ai_submission_settings enable row level security;
revoke all on public.sos_ai_submission_settings from public,anon,authenticated,service_role;
grant select,update on public.sos_ai_submission_settings to service_role;

alter table public.sos_ai_jobs
  add column origin text not null default 'pilot' check(origin in ('pilot','submission')),
  add column evidence_sealed_at timestamptz;
create index sos_ai_submission_pending on public.sos_ai_jobs(created_at,id)
  where origin='submission' and state in ('queued','processing');

-- Keep the explicit legacy pilot entry point in its own lane. Otherwise a
-- TEST ONLY submission could bypass activation and one-attempt protection.
create or replace function public.claim_sos_ai_job(p_references uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where origin='pilot' and reference=any(p_references) and state='processing' and lease_until<clock_timestamp() and (attempts>=2 or prompt_version='sos-v1');
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.reference=q.reference and v.input_version=q.input_version and v.original_hash=q.original_hash
  where q.origin='pilot' and q.reference=any(p_references) and q.report->>'description' like 'TEST ONLY%' and q.attempts<2
   and (q.state='queued' or (q.state='processing' and q.lease_until<clock_timestamp()))
  order by q.created_at,q.id for update of q skip locked limit 1;
 if not found then return null; end if;
 update public.sos_ai_jobs set state='processing',prompt_version='sos-v2',attempts=attempts+1,lease_token=gen_random_uuid(),
  lease_until=clock_timestamp()+interval '90 seconds',error_code=null,updated_at=clock_timestamp()
  where id=j.id returning * into j;
 return jsonb_build_object('id',j.id,'lease_token',j.lease_token,'attempts',j.attempts,
  'request_reference',j.reference,'input_version',j.input_version,'original_hash',j.original_hash,
  'schema_version','1','prompt_version',j.prompt_version,'report',j.report,'evidence_bundle',j.evidence_bundle);
end $$;

create function public.queue_saved_sos_ai(p_reference uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
  if not coalesce((select enabled from public.sos_ai_submission_settings where singleton),false) then return null; end if;
  -- Preserve the report -> job lock order used by edits, evidence sealing and completion.
  select * into r from public.citizen_sos_requests where reference=p_reference for update;
  if r.reference is null or r.status<>'under_review' then return null; end if;
  select * into strict v from public.sos_ai_input_versions where reference=p_reference;
  insert into public.sos_ai_jobs(reference,input_version,original_hash,prompt_version,origin,report,evidence_bundle)
  values(r.reference,v.input_version,v.original_hash,'sos-v2','submission',jsonb_build_object(
    'description',r.original->>'description','emergency',r.original->'emergency',
    'water_level',r.original->'waterLevel','reported_urgency',r.original->'reportedUrgency',
    'people',r.original->'people','extra_help',coalesce(r.original->'extraHelp','[]'::jsonb)),
    '{"items":[],"limitations":["Monitoring context has not been collected yet."]}'::jsonb)
  on conflict(reference,input_version) do nothing returning id into job;
  if job is null then select id into strict job from public.sos_ai_jobs where reference=r.reference and input_version=v.input_version; end if;
  return job;
end $$;
revoke all on function public.queue_saved_sos_ai(uuid) from public,anon,authenticated;
grant execute on function public.queue_saved_sos_ai(uuid) to service_role;

create function public.track_saved_sos_ai_submission() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and old.original is not distinct from new.original then return new; end if;
  if new.status='under_review' then perform public.queue_saved_sos_ai(new.reference); end if;
  return new;
end $$;
revoke all on function public.track_saved_sos_ai_submission() from public,anon,authenticated,service_role;
-- PostgreSQL fires same-event triggers alphabetically: input version exists first.
create trigger sos_ai_submission_queue after insert or update of original on public.citizen_sos_requests
  for each row execute function public.track_saved_sos_ai_submission();

create function public.claim_saved_sos_ai_job() returns jsonb
language plpgsql security definer set search_path='' as $$
declare candidate record; r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if not coalesce((select enabled from public.sos_ai_submission_settings where singleton),false) then return null; end if;
  -- Bound housekeeping and claims. Report locks precede job locks, preventing an edit/completion inversion.
  for candidate in
    select q.id,saved_report.reference from public.sos_ai_jobs q
    join public.citizen_sos_requests saved_report on saved_report.reference=q.reference
    where q.origin='submission' and (q.state='queued' or (q.state='processing' and q.lease_until<=clock_timestamp()))
    order by q.created_at,q.id for update of saved_report skip locked limit 20
  loop
    select * into r from public.citizen_sos_requests where reference=candidate.reference;
    select * into j from public.sos_ai_jobs where id=candidate.id for update;
    select * into v from public.sos_ai_input_versions where reference=r.reference;
    if j.state not in ('queued','processing') then continue; end if;
    if r.status<>'under_review' then
      update public.sos_ai_jobs set state='failed',error_code='invalid_input',lease_until=null,updated_at=clock_timestamp() where id=j.id;
      continue;
    end if;
    if j.input_version is distinct from v.input_version or j.original_hash is distinct from v.original_hash then
      update public.sos_ai_jobs set state='failed',error_code='original_changed',lease_until=null,updated_at=clock_timestamp() where id=j.id;
      continue;
    end if;
    -- A prior attempt may have reached the provider. Never turn an uncertain result into another paid call.
    if j.attempts<>0 or j.state='processing' then
      update public.sos_ai_jobs set state='failed',error_code='result_uncertain',lease_until=null,updated_at=clock_timestamp() where id=j.id;
      continue;
    end if;
    update public.sos_ai_jobs set state='processing',attempts=1,lease_token=gen_random_uuid(),
      lease_until=clock_timestamp()+interval '90 seconds',evidence_sealed_at=null,error_code=null,updated_at=clock_timestamp()
      where id=j.id returning * into j;
    return jsonb_build_object('id',j.id,'lease_token',j.lease_token,'attempts',j.attempts,
      'request_reference',j.reference,'input_version',j.input_version,'original_hash',j.original_hash,
      'schema_version','1','prompt_version',j.prompt_version,'report',j.report,'evidence_bundle',j.evidence_bundle,
      'location',r.original->'location','received_at',r.received_at);
  end loop;
  return null;
end $$;
revoke all on function public.claim_saved_sos_ai_job() from public,anon,authenticated;
grant execute on function public.claim_saved_sos_ai_job() to service_role;

create function public.set_saved_sos_ai_evidence(p_job_id uuid,p_lease_token uuid,p_evidence_bundle jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
    or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
    or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
    or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
    raise exception 'Invalid evidence snapshot.' using errcode='22023';
  end if;
  select * into r from public.citizen_sos_requests where reference=(select reference from public.sos_ai_jobs where id=p_job_id) for update;
  select * into j from public.sos_ai_jobs where id=p_job_id for update;
  select * into v from public.sos_ai_input_versions where reference=r.reference;
  if not coalesce((select enabled from public.sos_ai_submission_settings where singleton),false)
    or r.status is distinct from 'under_review' or j.id is null or j.origin<>'submission'
    or j.state<>'processing' or j.attempts<>1 or j.lease_token is distinct from p_lease_token
    or j.lease_until<=clock_timestamp() or j.input_version is distinct from v.input_version or j.original_hash is distinct from v.original_hash then
    raise exception 'Saved submission changed or lease unavailable.' using errcode='PT409';
  end if;
  if j.evidence_sealed_at is not null then
    if j.evidence_bundle is distinct from p_evidence_bundle then
      raise exception 'Processing evidence is already sealed.' using errcode='PT409';
    end if;
    return j.evidence_bundle;
  end if;
  update public.sos_ai_jobs set evidence_bundle=p_evidence_bundle,evidence_sealed_at=clock_timestamp(),updated_at=clock_timestamp() where id=j.id;
  return p_evidence_bundle;
end $$;
revoke all on function public.set_saved_sos_ai_evidence(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.set_saved_sos_ai_evidence(uuid,uuid,jsonb) to service_role;

notify pgrst,'reload schema';

insert into supabase_migrations.schema_migrations(version,name,statements) values('202611300001','sos_ai_submission_queue',array[$intake_source$begin;

-- Durable intake only. Activation and provider spending are separate approvals.
create table public.sos_ai_submission_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into public.sos_ai_submission_settings(singleton,enabled) values(true,false);
alter table public.sos_ai_submission_settings enable row level security;
revoke all on public.sos_ai_submission_settings from public,anon,authenticated,service_role;
grant select,update on public.sos_ai_submission_settings to service_role;

alter table public.sos_ai_jobs
  add column origin text not null default 'pilot' check(origin in ('pilot','submission')),
  add column evidence_sealed_at timestamptz;
create index sos_ai_submission_pending on public.sos_ai_jobs(created_at,id)
  where origin='submission' and state in ('queued','processing');

-- Keep the explicit legacy pilot entry point in its own lane. Otherwise a
-- TEST ONLY submission could bypass activation and one-attempt protection.
create or replace function public.claim_sos_ai_job(p_references uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where origin='pilot' and reference=any(p_references) and state='processing' and lease_until<clock_timestamp() and (attempts>=2 or prompt_version='sos-v1');
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.reference=q.reference and v.input_version=q.input_version and v.original_hash=q.original_hash
  where q.origin='pilot' and q.reference=any(p_references) and q.report->>'description' like 'TEST ONLY%' and q.attempts<2
   and (q.state='queued' or (q.state='processing' and q.lease_until<clock_timestamp()))
  order by q.created_at,q.id for update of q skip locked limit 1;
 if not found then return null; end if;
 update public.sos_ai_jobs set state='processing',prompt_version='sos-v2',attempts=attempts+1,lease_token=gen_random_uuid(),
  lease_until=clock_timestamp()+interval '90 seconds',error_code=null,updated_at=clock_timestamp()
  where id=j.id returning * into j;
 return jsonb_build_object('id',j.id,'lease_token',j.lease_token,'attempts',j.attempts,
  'request_reference',j.reference,'input_version',j.input_version,'original_hash',j.original_hash,
  'schema_version','1','prompt_version',j.prompt_version,'report',j.report,'evidence_bundle',j.evidence_bundle);
end $$;

create function public.queue_saved_sos_ai(p_reference uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
  if not coalesce((select enabled from public.sos_ai_submission_settings where singleton),false) then return null; end if;
  -- Preserve the report -> job lock order used by edits, evidence sealing and completion.
  select * into r from public.citizen_sos_requests where reference=p_reference for update;
  if r.reference is null or r.status<>'under_review' then return null; end if;
  select * into strict v from public.sos_ai_input_versions where reference=p_reference;
  insert into public.sos_ai_jobs(reference,input_version,original_hash,prompt_version,origin,report,evidence_bundle)
  values(r.reference,v.input_version,v.original_hash,'sos-v2','submission',jsonb_build_object(
    'description',r.original->>'description','emergency',r.original->'emergency',
    'water_level',r.original->'waterLevel','reported_urgency',r.original->'reportedUrgency',
    'people',r.original->'people','extra_help',coalesce(r.original->'extraHelp','[]'::jsonb)),
    '{"items":[],"limitations":["Monitoring context has not been collected yet."]}'::jsonb)
  on conflict(reference,input_version) do nothing returning id into job;
  if job is null then select id into strict job from public.sos_ai_jobs where reference=r.reference and input_version=v.input_version; end if;
  return job;
end $$;
revoke all on function public.queue_saved_sos_ai(uuid) from public,anon,authenticated;
grant execute on function public.queue_saved_sos_ai(uuid) to service_role;

create function public.track_saved_sos_ai_submission() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and old.original is not distinct from new.original then return new; end if;
  if new.status='under_review' then perform public.queue_saved_sos_ai(new.reference); end if;
  return new;
end $$;
revoke all on function public.track_saved_sos_ai_submission() from public,anon,authenticated,service_role;
-- PostgreSQL fires same-event triggers alphabetically: input version exists first.
create trigger sos_ai_submission_queue after insert or update of original on public.citizen_sos_requests
  for each row execute function public.track_saved_sos_ai_submission();

create function public.claim_saved_sos_ai_job() returns jsonb
language plpgsql security definer set search_path='' as $$
declare candidate record; r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if not coalesce((select enabled from public.sos_ai_submission_settings where singleton),false) then return null; end if;
  -- Bound housekeeping and claims. Report locks precede job locks, preventing an edit/completion inversion.
  for candidate in
    select q.id,saved_report.reference from public.sos_ai_jobs q
    join public.citizen_sos_requests saved_report on saved_report.reference=q.reference
    where q.origin='submission' and (q.state='queued' or (q.state='processing' and q.lease_until<=clock_timestamp()))
    order by q.created_at,q.id for update of saved_report skip locked limit 20
  loop
    select * into r from public.citizen_sos_requests where reference=candidate.reference;
    select * into j from public.sos_ai_jobs where id=candidate.id for update;
    select * into v from public.sos_ai_input_versions where reference=r.reference;
    if j.state not in ('queued','processing') then continue; end if;
    if r.status<>'under_review' then
      update public.sos_ai_jobs set state='failed',error_code='invalid_input',lease_until=null,updated_at=clock_timestamp() where id=j.id;
      continue;
    end if;
    if j.input_version is distinct from v.input_version or j.original_hash is distinct from v.original_hash then
      update public.sos_ai_jobs set state='failed',error_code='original_changed',lease_until=null,updated_at=clock_timestamp() where id=j.id;
      continue;
    end if;
    -- A prior attempt may have reached the provider. Never turn an uncertain result into another paid call.
    if j.attempts<>0 or j.state='processing' then
      update public.sos_ai_jobs set state='failed',error_code='result_uncertain',lease_until=null,updated_at=clock_timestamp() where id=j.id;
      continue;
    end if;
    update public.sos_ai_jobs set state='processing',attempts=1,lease_token=gen_random_uuid(),
      lease_until=clock_timestamp()+interval '90 seconds',evidence_sealed_at=null,error_code=null,updated_at=clock_timestamp()
      where id=j.id returning * into j;
    return jsonb_build_object('id',j.id,'lease_token',j.lease_token,'attempts',j.attempts,
      'request_reference',j.reference,'input_version',j.input_version,'original_hash',j.original_hash,
      'schema_version','1','prompt_version',j.prompt_version,'report',j.report,'evidence_bundle',j.evidence_bundle,
      'location',r.original->'location','received_at',r.received_at);
  end loop;
  return null;
end $$;
revoke all on function public.claim_saved_sos_ai_job() from public,anon,authenticated;
grant execute on function public.claim_saved_sos_ai_job() to service_role;

create function public.set_saved_sos_ai_evidence(p_job_id uuid,p_lease_token uuid,p_evidence_bundle jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
    or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
    or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
    or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
    raise exception 'Invalid evidence snapshot.' using errcode='22023';
  end if;
  select * into r from public.citizen_sos_requests where reference=(select reference from public.sos_ai_jobs where id=p_job_id) for update;
  select * into j from public.sos_ai_jobs where id=p_job_id for update;
  select * into v from public.sos_ai_input_versions where reference=r.reference;
  if not coalesce((select enabled from public.sos_ai_submission_settings where singleton),false)
    or r.status is distinct from 'under_review' or j.id is null or j.origin<>'submission'
    or j.state<>'processing' or j.attempts<>1 or j.lease_token is distinct from p_lease_token
    or j.lease_until<=clock_timestamp() or j.input_version is distinct from v.input_version or j.original_hash is distinct from v.original_hash then
    raise exception 'Saved submission changed or lease unavailable.' using errcode='PT409';
  end if;
  if j.evidence_sealed_at is not null then
    if j.evidence_bundle is distinct from p_evidence_bundle then
      raise exception 'Processing evidence is already sealed.' using errcode='PT409';
    end if;
    return j.evidence_bundle;
  end if;
  update public.sos_ai_jobs set evidence_bundle=p_evidence_bundle,evidence_sealed_at=clock_timestamp(),updated_at=clock_timestamp() where id=j.id;
  return p_evidence_bundle;
end $$;
revoke all on function public.set_saved_sos_ai_evidence(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.set_saved_sos_ai_evidence(uuid,uuid,jsonb) to service_role;

notify pgrst,'reload schema';
commit;
$intake_source$]);
commit;
