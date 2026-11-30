begin;
set local lock_timeout='5s';
set local statement_timeout='60s';
-- One analysis per original input version, including completed historical summaries.
-- Preserve active leases so an in-flight v1 worker can finish its own v1 job.
-- A new claim selects v2. An expired v1 lease with uncertain execution is terminal.
alter table public.sos_ai_jobs
  drop constraint sos_ai_jobs_prompt_version_check,
  add constraint sos_ai_jobs_prompt_version_check check (prompt_version in ('sos-v1','sos-v2')),
  alter column prompt_version set default 'sos-v2',
  drop constraint sos_ai_jobs_reference_input_version_prompt_version_key,
  add constraint sos_ai_jobs_reference_input_version_key unique(reference,input_version);

create or replace function public.enqueue_sos_ai(p_reference uuid,p_evidence_bundle jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
 select * into r from public.citizen_sos_requests where reference=p_reference for update;
 if r.reference is null or coalesce(r.original->>'description','') not like 'TEST ONLY%' then
  raise exception 'Local pilot requires an explicitly labelled synthetic report.' using errcode='22023';
 end if;
 if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
  or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
  or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
  or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
  raise exception 'Invalid evidence snapshot.' using errcode='22023';
 end if;
 select * into strict v from public.sos_ai_input_versions where reference=p_reference;
 insert into public.sos_ai_jobs(reference,input_version,original_hash,report,evidence_bundle)
 values(p_reference,v.input_version,v.original_hash,jsonb_build_object(
  'description',r.original->>'description','emergency',r.original->'emergency',
  'water_level',r.original->'waterLevel','reported_urgency',r.original->'reportedUrgency',
  'people',r.original->'people','extra_help',coalesce(r.original->'extraHelp','[]'::jsonb)),p_evidence_bundle)
 on conflict(reference,input_version) do nothing returning id into job;
 if job is null then select id into strict job from public.sos_ai_jobs
  where reference=p_reference and input_version=v.input_version; end if;
 return job;
end $$;

create or replace function public.claim_sos_ai_job(p_references uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where reference=any(p_references) and state='processing' and lease_until<clock_timestamp() and (attempts>=2 or prompt_version='sos-v1');
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.reference=q.reference and v.input_version=q.input_version and v.original_hash=q.original_hash
  where q.reference=any(p_references) and q.report->>'description' like 'TEST ONLY%' and q.attempts<2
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


insert into supabase_migrations.schema_migrations(version,name,statements) values('202611280002','sos_ai_cleaned_message',array[$approved_source$begin;
-- One analysis per original input version, including completed historical summaries.
-- Preserve active leases so an in-flight v1 worker can finish its own v1 job.
-- A new claim selects v2. An expired v1 lease with uncertain execution is terminal.
alter table public.sos_ai_jobs
  drop constraint sos_ai_jobs_prompt_version_check,
  add constraint sos_ai_jobs_prompt_version_check check (prompt_version in ('sos-v1','sos-v2')),
  alter column prompt_version set default 'sos-v2',
  drop constraint sos_ai_jobs_reference_input_version_prompt_version_key,
  add constraint sos_ai_jobs_reference_input_version_key unique(reference,input_version);

create or replace function public.enqueue_sos_ai(p_reference uuid,p_evidence_bundle jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
 select * into r from public.citizen_sos_requests where reference=p_reference for update;
 if r.reference is null or coalesce(r.original->>'description','') not like 'TEST ONLY%' then
  raise exception 'Local pilot requires an explicitly labelled synthetic report.' using errcode='22023';
 end if;
 if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
  or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
  or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
  or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
  raise exception 'Invalid evidence snapshot.' using errcode='22023';
 end if;
 select * into strict v from public.sos_ai_input_versions where reference=p_reference;
 insert into public.sos_ai_jobs(reference,input_version,original_hash,report,evidence_bundle)
 values(p_reference,v.input_version,v.original_hash,jsonb_build_object(
  'description',r.original->>'description','emergency',r.original->'emergency',
  'water_level',r.original->'waterLevel','reported_urgency',r.original->'reportedUrgency',
  'people',r.original->'people','extra_help',coalesce(r.original->'extraHelp','[]'::jsonb)),p_evidence_bundle)
 on conflict(reference,input_version) do nothing returning id into job;
 if job is null then select id into strict job from public.sos_ai_jobs
  where reference=p_reference and input_version=v.input_version; end if;
 return job;
end $$;

create or replace function public.claim_sos_ai_job(p_references uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where reference=any(p_references) and state='processing' and lease_until<clock_timestamp() and (attempts>=2 or prompt_version='sos-v1');
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.reference=q.reference and v.input_version=q.input_version and v.original_hash=q.original_hash
  where q.reference=any(p_references) and q.report->>'description' like 'TEST ONLY%' and q.attempts<2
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

commit;
$approved_source$]);
commit;
