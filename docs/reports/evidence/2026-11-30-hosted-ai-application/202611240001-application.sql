begin;
set local lock_timeout='5s';
set local statement_timeout='60s';
-- Local pilot: explicit trusted enqueue only. No automatic provider calls or
-- notification side effects. Original SOS and operational priority stay untouched.
create table public.sos_ai_input_versions (
 reference uuid primary key references public.citizen_sos_requests(reference) on delete cascade,
 input_version integer not null default 1 check(input_version>0),
 original_hash text not null,
 updated_at timestamptz not null default clock_timestamp()
);
create table public.sos_ai_jobs (
 id uuid primary key default gen_random_uuid(),
 reference uuid not null references public.citizen_sos_requests(reference) on delete cascade,
 input_version integer not null check(input_version>0),
 original_hash text not null,
 prompt_version text not null default 'sos-v1' check(prompt_version='sos-v1'),
 report jsonb not null,
 evidence_bundle jsonb not null,
 state text not null default 'queued' check(state in ('queued','processing','succeeded','failed')),
 attempts integer not null default 0 check(attempts between 0 and 2),
 lease_token uuid,
 lease_until timestamptz,
 error_code text,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 unique(reference,input_version,prompt_version)
);
create index sos_ai_jobs_pending on public.sos_ai_jobs(state,created_at) where state in ('queued','processing');
create table public.sos_ai_assessments (
 id uuid primary key default gen_random_uuid(),
 job_id uuid not null unique references public.sos_ai_jobs(id) on delete cascade,
 reference uuid not null references public.citizen_sos_requests(reference) on delete cascade,
 input_version integer not null,
 result jsonb not null,
 created_at timestamptz not null default clock_timestamp()
);
create table public.sos_ai_resource_reviews (
 assessment_id uuid primary key references public.sos_ai_assessments(id) on delete cascade,
 reviewer_uid text not null,
 review_note text not null check(length(review_note)<=1000),
 reviewed_at timestamptz not null default clock_timestamp()
);
create table public.area_ai_briefings (
 id uuid primary key default gen_random_uuid(),
 area_id text not null check(length(area_id) between 1 and 100),
 area_label text not null check(length(area_label) between 1 and 200),
 audience text not null check(audience in ('admin','volunteer')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=65536),
 generated_at timestamptz not null,
 valid_until timestamptz not null,
 created_at timestamptz not null default clock_timestamp(),
 check(valid_until>generated_at), unique(area_id,audience,generated_at)
);
alter table public.sos_ai_input_versions enable row level security;
alter table public.sos_ai_jobs enable row level security;
alter table public.sos_ai_assessments enable row level security;
alter table public.sos_ai_resource_reviews enable row level security;
alter table public.area_ai_briefings enable row level security;
revoke all on public.sos_ai_input_versions,public.sos_ai_jobs,public.sos_ai_assessments,public.sos_ai_resource_reviews,public.area_ai_briefings from public,anon,authenticated;
grant all on public.sos_ai_input_versions,public.sos_ai_jobs,public.sos_ai_assessments,public.sos_ai_resource_reviews,public.area_ai_briefings to service_role;

create function public.track_sos_ai_input_version() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into public.sos_ai_input_versions(reference,original_hash)
   values(new.reference,encode(sha256(convert_to(new.original::text,'UTF8')),'hex'));
 elsif old.original is distinct from new.original then
  insert into public.sos_ai_input_versions(reference,input_version,original_hash)
   values(new.reference,2,encode(sha256(convert_to(new.original::text,'UTF8')),'hex'))
   on conflict(reference) do update set input_version=public.sos_ai_input_versions.input_version+1,
    original_hash=excluded.original_hash,updated_at=clock_timestamp();
  update public.sos_ai_jobs set state='failed',error_code='original_changed',lease_until=null,updated_at=clock_timestamp()
   where reference=new.reference and state in ('queued','processing');
 end if;
 return new;
end $$;
revoke all on function public.track_sos_ai_input_version() from public,anon,authenticated,service_role;
create trigger sos_ai_input_version after insert or update of original on public.citizen_sos_requests
 for each row execute function public.track_sos_ai_input_version();
insert into public.sos_ai_input_versions(reference,original_hash)
 select reference,encode(sha256(convert_to(original::text,'UTF8')),'hex') from public.citizen_sos_requests;

create function public.enqueue_sos_ai(p_reference uuid,p_evidence_bundle jsonb) returns uuid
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
 on conflict(reference,input_version,prompt_version) do nothing returning id into job;
 if job is null then select id into strict job from public.sos_ai_jobs
  where reference=p_reference and input_version=v.input_version and prompt_version='sos-v1'; end if;
 return job;
end $$;

create function public.claim_sos_ai_job(p_references uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where reference=any(p_references) and state='processing' and lease_until<clock_timestamp() and attempts>=2;
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.reference=q.reference and v.input_version=q.input_version and v.original_hash=q.original_hash
  where q.reference=any(p_references) and q.report->>'description' like 'TEST ONLY%' and q.attempts<2
   and (q.state='queued' or (q.state='processing' and q.lease_until<clock_timestamp()))
  order by q.created_at,q.id for update of q skip locked limit 1;
 if not found then return null; end if;
 update public.sos_ai_jobs set state='processing',attempts=attempts+1,lease_token=gen_random_uuid(),
  lease_until=clock_timestamp()+interval '90 seconds',error_code=null,updated_at=clock_timestamp()
  where id=j.id returning * into j;
 return jsonb_build_object('id',j.id,'lease_token',j.lease_token,'attempts',j.attempts,
  'request_reference',j.reference,'input_version',j.input_version,'original_hash',j.original_hash,
  'schema_version','1','report',j.report,'evidence_bundle',j.evidence_bundle);
end $$;

create function public.fail_sos_ai_job(p_job_id uuid,p_lease_token uuid,p_error_code text,p_retryable boolean default false) returns void
language plpgsql security definer set search_path='' as $$
begin
 if p_error_code is null or p_error_code not in ('provider_unavailable','provider_timeout','service_unavailable','invalid_output','invalid_input','configuration_missing','authentication_failed','provider_refused','provider_truncated','result_uncertain') then
  raise exception 'Unsupported safe error code.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state=case when coalesce(p_retryable,false) and p_error_code='provider_unavailable' and attempts<2 then 'queued' else 'failed' end,
  error_code=p_error_code,lease_until=null,updated_at=clock_timestamp()
  where id=p_job_id and lease_token=p_lease_token and state='processing' and lease_until>clock_timestamp();
 if not found then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
end $$;

create function public.sos_ai_evidence_stale(p_bundle jsonb) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from jsonb_array_elements(coalesce(p_bundle->'items','[]'::jsonb)) e
  where coalesce(e->>'historical','false')='true'
   or e->>'fetched_at' is null
   or (e->>'fetched_at')::timestamptz>now()+interval '2 minutes'
   or (e->>'valid_until' is not null and (e->>'valid_until')::timestamptz<=now())
   or (e->>'kind'='forecast' and (e->>'fetched_at')::timestamptz<=now()-interval '15 minutes')
   or (e->>'kind'='warning' and (e->>'fetched_at')::timestamptz<=now()-interval '30 minutes')
   or (e->>'kind' in ('rainfall','river_level') and (e->>'observed_at' is null
    or (e->>'observed_at')::timestamptz<=now()-interval '30 minutes'
    or (e->>'observed_at')::timestamptz>now()+interval '2 minutes')));
$$;

create function public.finish_sos_ai_job(p_job_id uuid,p_lease_token uuid,p_result jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype; a public.sos_ai_assessments%rowtype;
 key text; item jsonb; cited text; known text[]; bundle jsonb;
begin
 -- Match lock order of original updates/enqueue: report first, then job.
 perform 1 from public.citizen_sos_requests where reference=(select reference from public.sos_ai_jobs where id=p_job_id) for update;
 select * into j from public.sos_ai_jobs where id=p_job_id for update;
 select * into v from public.sos_ai_input_versions where reference=j.reference;
 if j.id is null or j.lease_token is distinct from p_lease_token or j.input_version is distinct from v.input_version or j.original_hash is distinct from v.original_hash then
  raise exception 'Job changed or lease unavailable.' using errcode='PT409';
 end if;
 select * into a from public.sos_ai_assessments where job_id=j.id;
 if a.id is not null then
  if a.result is distinct from p_result then raise exception 'Saved result is immutable.' using errcode='PT409'; end if;
  return jsonb_build_object('state','succeeded','assessment_id',a.id);
 end if;
 if j.state<>'processing' or j.lease_until<=clock_timestamp() then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
 if jsonb_typeof(p_result) is distinct from 'object' or octet_length(p_result::text)>65536
  or jsonb_typeof(p_result->'assessment') is distinct from 'object'
  or jsonb_typeof(p_result->'provenance') is distinct from 'object'
  or p_result->'provenance'->>'provider' is distinct from 'openai'
  or p_result->'provenance'->>'schema_version' is distinct from '1'
  or p_result->'provenance'->>'prompt_version' is distinct from j.prompt_version
  or coalesce(p_result->'provenance'->>'input_hash','') !~ '^[a-f0-9]{64}$'
  or p_result->'evidence_bundle' is distinct from j.evidence_bundle
  or jsonb_typeof(p_result->'assessment'->'summary') is distinct from 'string' then
  raise exception 'Invalid validated analysis envelope.' using errcode='22023';
 end if;
 foreach key in array array['reported_facts','conflicts','unknowns','clarification_questions','context_assessment','resource_recommendations','limitations'] loop
  if jsonb_typeof(p_result->'assessment'->key) is distinct from 'array' or jsonb_array_length(p_result->'assessment'->key)>50 then
   raise exception 'Invalid analysis arrays.' using errcode='22023'; end if;
 end loop;
 known := array['report:description','report:emergency','report:water_level','report:reported_urgency','report:people','report:extra_help'];
 select known || coalesce(array_agg(e->>'id'),'{}'::text[]) into known from jsonb_array_elements(j.evidence_bundle->'items') e;
 foreach key in array array['reported_facts','conflicts','context_assessment','resource_recommendations'] loop
  for item in select value from jsonb_array_elements(p_result->'assessment'->key) loop
   if jsonb_typeof(item->'evidence_ids') is distinct from 'array' or jsonb_array_length(item->'evidence_ids')=0 then
    raise exception 'Analysis must cite supplied evidence.' using errcode='22023'; end if;
   for cited in select jsonb_array_elements_text(item->'evidence_ids') loop
    if not (cited=any(known)) then raise exception 'Unknown evidence reference.' using errcode='22023'; end if;
   end loop;
   if item ? 'excerpts' then
    if jsonb_typeof(item->'excerpts') is distinct from 'array' then raise exception 'Invalid excerpts.' using errcode='22023'; end if;
    for cited in select jsonb_array_elements_text(item->'excerpts') loop
     if length(cited)=0 or position(cited in (j.report->>'description'))=0 then raise exception 'Excerpt not supplied by report.' using errcode='22023'; end if;
    end loop;
   end if;
  end loop;
 end loop;
 insert into public.sos_ai_assessments(job_id,reference,input_version,result)
  values(j.id,j.reference,j.input_version,p_result) returning * into a;
 update public.sos_ai_jobs set state='succeeded',lease_until=null,updated_at=clock_timestamp() where id=j.id;
 return jsonb_build_object('state','succeeded','assessment_id',a.id);
end $$;

create function public.get_sos_ai_assessment(p_reference uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype; a public.sos_ai_assessments%rowtype; v integer;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 select input_version into v from public.sos_ai_input_versions where reference=p_reference;
 select * into j from public.sos_ai_jobs where reference=p_reference and input_version=v order by created_at desc limit 1;
 if j.id is null then return jsonb_build_object('state','unavailable','input_version',v,'assessment_id',null,'assessment',null,'provenance',null,'evidence_bundle',null,'resources_reviewed',false,'evidence_stale',false,'error_code','not_processed'); end if;
 select * into a from public.sos_ai_assessments where job_id=j.id;
 return jsonb_build_object('state',j.state,'input_version',j.input_version,'assessment_id',a.id,
  'assessment',a.result->'assessment','provenance',a.result->'provenance','evidence_bundle',j.evidence_bundle,
  'resources_reviewed',exists(select 1 from public.sos_ai_resource_reviews where assessment_id=a.id),
  'evidence_stale',public.sos_ai_evidence_stale(j.evidence_bundle),'error_code',j.error_code);
end $$;

create function public.review_sos_ai_resources(p_assessment_id uuid,p_review_note text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a public.sos_ai_assessments%rowtype; review public.sos_ai_resource_reviews%rowtype;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 if length(coalesce(p_review_note,''))>1000 then raise exception 'Review note too long.' using errcode='22023'; end if;
 perform 1 from public.citizen_sos_requests where reference=(select reference from public.sos_ai_assessments where id=p_assessment_id) for update;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.reference=a1.reference and v.input_version=a1.input_version
  join public.sos_ai_jobs j on j.id=a1.job_id and j.state='succeeded' where a1.id=p_assessment_id;
 if a.id is null or public.sos_ai_evidence_stale(a.result->'evidence_bundle') then raise exception 'Assessment changed or evidence expired. Refresh.' using errcode='PT409'; end if;
 insert into public.sos_ai_resource_reviews(assessment_id,reviewer_uid,review_note) values(a.id,auth.jwt()->>'sub',btrim(coalesce(p_review_note,''))) on conflict(assessment_id) do nothing;
 select * into strict review from public.sos_ai_resource_reviews where assessment_id=a.id;
 return jsonb_build_object('assessment_id',a.id,'resources_reviewed',true,'reviewed_at',review.reviewed_at);
end $$;

create function public.get_mission_ai_resources(p_reference uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor text:=auth.jwt()->>'sub'; a public.sos_ai_assessments%rowtype; reviewed timestamptz;
begin
 if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where uid=actor and status='approved')
  or not exists(select 1 from public.sos_mission_assignments m join public.citizen_sos_requests r on r.reference=m.reference
   where m.reference=p_reference and m.volunteer_uid=actor and r.status in ('assigned','en_route','assistance_in_progress','completed')) then
  raise exception 'Assigned approved Volunteer access required.' using errcode='42501'; end if;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.reference=a1.reference and v.input_version=a1.input_version
  join public.sos_ai_resource_reviews rr on rr.assessment_id=a1.id where a1.reference=p_reference order by a1.created_at desc limit 1;
 if a.id is null then return jsonb_build_object('state','unavailable','assessment_id',null,'resources','[]'::jsonb,'reviewed_at',null,'generated_at',null,'limitations','[]'::jsonb,'evidence_stale',false); end if;
 select reviewed_at into reviewed from public.sos_ai_resource_reviews where assessment_id=a.id;
 return jsonb_build_object('state','succeeded','assessment_id',a.id,'resources',a.result->'assessment'->'resource_recommendations',
  'reviewed_at',reviewed,'generated_at',a.result->'provenance'->'generated_at','limitations',a.result->'assessment'->'limitations',
  'evidence_stale',public.sos_ai_evidence_stale(a.result->'evidence_bundle'));
end $$;

create function public.get_area_ai_briefing(p_area_id text,p_audience text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a public.area_ai_briefings%rowtype; actor text:=auth.jwt()->>'sub';
begin
 if p_audience='admin' then
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 elsif p_audience='volunteer' then
  if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where uid=actor and status='approved') then raise exception 'Approved Volunteer access required.' using errcode='42501'; end if;
 else raise exception 'Choose a briefing audience.' using errcode='22023'; end if;
 if p_area_id is null or length(p_area_id) not between 1 and 100 then raise exception 'Choose an area.' using errcode='22023'; end if;
 select * into a from public.area_ai_briefings where area_id=p_area_id and audience=p_audience order by generated_at desc limit 1;
 if a.id is null then return jsonb_build_object('state','unavailable','area_id',p_area_id,'area_label',p_area_id,'audience',p_audience,'generated_at',null,'input_window',null,'counts','{}'::jsonb,'summary',null,'outstanding_needs','[]'::jsonb,'monitoring_context','[]'::jsonb,'limitations',jsonb_build_array('No locally generated briefing is available.'),'evidence_stale',false); end if;
 return jsonb_build_object('state','succeeded','area_id',a.area_id,'area_label',a.area_label,'audience',a.audience,
  'generated_at',a.generated_at,'input_window',a.payload->'input_window','counts',a.payload->'counts',
  'summary',a.payload->'summary','outstanding_needs',a.payload->'outstanding_needs','monitoring_context',a.payload->'monitoring_context',
  'limitations',a.payload->'limitations','evidence_stale',a.valid_until<=now());
end $$;

revoke all on function public.enqueue_sos_ai(uuid,jsonb),public.claim_sos_ai_job(uuid[]),public.fail_sos_ai_job(uuid,uuid,text,boolean),public.finish_sos_ai_job(uuid,uuid,jsonb),public.sos_ai_evidence_stale(jsonb) from public,anon,authenticated;
grant execute on function public.enqueue_sos_ai(uuid,jsonb),public.claim_sos_ai_job(uuid[]),public.fail_sos_ai_job(uuid,uuid,text,boolean),public.finish_sos_ai_job(uuid,uuid,jsonb),public.sos_ai_evidence_stale(jsonb) to service_role;
revoke all on function public.get_sos_ai_assessment(uuid),public.review_sos_ai_resources(uuid,text),public.get_mission_ai_resources(uuid),public.get_area_ai_briefing(text,text) from public,anon,authenticated;
grant execute on function public.get_sos_ai_assessment(uuid),public.review_sos_ai_resources(uuid,text),public.get_mission_ai_resources(uuid),public.get_area_ai_briefing(text,text) to authenticated;
notify pgrst,'reload schema';

insert into supabase_migrations.schema_migrations(version,name,statements) values('202611240001','sos_ai',array[$approved_source$begin;
-- Local pilot: explicit trusted enqueue only. No automatic provider calls or
-- notification side effects. Original SOS and operational priority stay untouched.
create table public.sos_ai_input_versions (
 reference uuid primary key references public.citizen_sos_requests(reference) on delete cascade,
 input_version integer not null default 1 check(input_version>0),
 original_hash text not null,
 updated_at timestamptz not null default clock_timestamp()
);
create table public.sos_ai_jobs (
 id uuid primary key default gen_random_uuid(),
 reference uuid not null references public.citizen_sos_requests(reference) on delete cascade,
 input_version integer not null check(input_version>0),
 original_hash text not null,
 prompt_version text not null default 'sos-v1' check(prompt_version='sos-v1'),
 report jsonb not null,
 evidence_bundle jsonb not null,
 state text not null default 'queued' check(state in ('queued','processing','succeeded','failed')),
 attempts integer not null default 0 check(attempts between 0 and 2),
 lease_token uuid,
 lease_until timestamptz,
 error_code text,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 unique(reference,input_version,prompt_version)
);
create index sos_ai_jobs_pending on public.sos_ai_jobs(state,created_at) where state in ('queued','processing');
create table public.sos_ai_assessments (
 id uuid primary key default gen_random_uuid(),
 job_id uuid not null unique references public.sos_ai_jobs(id) on delete cascade,
 reference uuid not null references public.citizen_sos_requests(reference) on delete cascade,
 input_version integer not null,
 result jsonb not null,
 created_at timestamptz not null default clock_timestamp()
);
create table public.sos_ai_resource_reviews (
 assessment_id uuid primary key references public.sos_ai_assessments(id) on delete cascade,
 reviewer_uid text not null,
 review_note text not null check(length(review_note)<=1000),
 reviewed_at timestamptz not null default clock_timestamp()
);
create table public.area_ai_briefings (
 id uuid primary key default gen_random_uuid(),
 area_id text not null check(length(area_id) between 1 and 100),
 area_label text not null check(length(area_label) between 1 and 200),
 audience text not null check(audience in ('admin','volunteer')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=65536),
 generated_at timestamptz not null,
 valid_until timestamptz not null,
 created_at timestamptz not null default clock_timestamp(),
 check(valid_until>generated_at), unique(area_id,audience,generated_at)
);
alter table public.sos_ai_input_versions enable row level security;
alter table public.sos_ai_jobs enable row level security;
alter table public.sos_ai_assessments enable row level security;
alter table public.sos_ai_resource_reviews enable row level security;
alter table public.area_ai_briefings enable row level security;
revoke all on public.sos_ai_input_versions,public.sos_ai_jobs,public.sos_ai_assessments,public.sos_ai_resource_reviews,public.area_ai_briefings from public,anon,authenticated;
grant all on public.sos_ai_input_versions,public.sos_ai_jobs,public.sos_ai_assessments,public.sos_ai_resource_reviews,public.area_ai_briefings to service_role;

create function public.track_sos_ai_input_version() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into public.sos_ai_input_versions(reference,original_hash)
   values(new.reference,encode(sha256(convert_to(new.original::text,'UTF8')),'hex'));
 elsif old.original is distinct from new.original then
  insert into public.sos_ai_input_versions(reference,input_version,original_hash)
   values(new.reference,2,encode(sha256(convert_to(new.original::text,'UTF8')),'hex'))
   on conflict(reference) do update set input_version=public.sos_ai_input_versions.input_version+1,
    original_hash=excluded.original_hash,updated_at=clock_timestamp();
  update public.sos_ai_jobs set state='failed',error_code='original_changed',lease_until=null,updated_at=clock_timestamp()
   where reference=new.reference and state in ('queued','processing');
 end if;
 return new;
end $$;
revoke all on function public.track_sos_ai_input_version() from public,anon,authenticated,service_role;
create trigger sos_ai_input_version after insert or update of original on public.citizen_sos_requests
 for each row execute function public.track_sos_ai_input_version();
insert into public.sos_ai_input_versions(reference,original_hash)
 select reference,encode(sha256(convert_to(original::text,'UTF8')),'hex') from public.citizen_sos_requests;

create function public.enqueue_sos_ai(p_reference uuid,p_evidence_bundle jsonb) returns uuid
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
 on conflict(reference,input_version,prompt_version) do nothing returning id into job;
 if job is null then select id into strict job from public.sos_ai_jobs
  where reference=p_reference and input_version=v.input_version and prompt_version='sos-v1'; end if;
 return job;
end $$;

create function public.claim_sos_ai_job(p_references uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where reference=any(p_references) and state='processing' and lease_until<clock_timestamp() and attempts>=2;
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.reference=q.reference and v.input_version=q.input_version and v.original_hash=q.original_hash
  where q.reference=any(p_references) and q.report->>'description' like 'TEST ONLY%' and q.attempts<2
   and (q.state='queued' or (q.state='processing' and q.lease_until<clock_timestamp()))
  order by q.created_at,q.id for update of q skip locked limit 1;
 if not found then return null; end if;
 update public.sos_ai_jobs set state='processing',attempts=attempts+1,lease_token=gen_random_uuid(),
  lease_until=clock_timestamp()+interval '90 seconds',error_code=null,updated_at=clock_timestamp()
  where id=j.id returning * into j;
 return jsonb_build_object('id',j.id,'lease_token',j.lease_token,'attempts',j.attempts,
  'request_reference',j.reference,'input_version',j.input_version,'original_hash',j.original_hash,
  'schema_version','1','report',j.report,'evidence_bundle',j.evidence_bundle);
end $$;

create function public.fail_sos_ai_job(p_job_id uuid,p_lease_token uuid,p_error_code text,p_retryable boolean default false) returns void
language plpgsql security definer set search_path='' as $$
begin
 if p_error_code is null or p_error_code not in ('provider_unavailable','provider_timeout','service_unavailable','invalid_output','invalid_input','configuration_missing','authentication_failed','provider_refused','provider_truncated','result_uncertain') then
  raise exception 'Unsupported safe error code.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set state=case when coalesce(p_retryable,false) and p_error_code='provider_unavailable' and attempts<2 then 'queued' else 'failed' end,
  error_code=p_error_code,lease_until=null,updated_at=clock_timestamp()
  where id=p_job_id and lease_token=p_lease_token and state='processing' and lease_until>clock_timestamp();
 if not found then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
end $$;

create function public.sos_ai_evidence_stale(p_bundle jsonb) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from jsonb_array_elements(coalesce(p_bundle->'items','[]'::jsonb)) e
  where coalesce(e->>'historical','false')='true'
   or e->>'fetched_at' is null
   or (e->>'fetched_at')::timestamptz>now()+interval '2 minutes'
   or (e->>'valid_until' is not null and (e->>'valid_until')::timestamptz<=now())
   or (e->>'kind'='forecast' and (e->>'fetched_at')::timestamptz<=now()-interval '15 minutes')
   or (e->>'kind'='warning' and (e->>'fetched_at')::timestamptz<=now()-interval '30 minutes')
   or (e->>'kind' in ('rainfall','river_level') and (e->>'observed_at' is null
    or (e->>'observed_at')::timestamptz<=now()-interval '30 minutes'
    or (e->>'observed_at')::timestamptz>now()+interval '2 minutes')));
$$;

create function public.finish_sos_ai_job(p_job_id uuid,p_lease_token uuid,p_result jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype; a public.sos_ai_assessments%rowtype;
 key text; item jsonb; cited text; known text[]; bundle jsonb;
begin
 -- Match lock order of original updates/enqueue: report first, then job.
 perform 1 from public.citizen_sos_requests where reference=(select reference from public.sos_ai_jobs where id=p_job_id) for update;
 select * into j from public.sos_ai_jobs where id=p_job_id for update;
 select * into v from public.sos_ai_input_versions where reference=j.reference;
 if j.id is null or j.lease_token is distinct from p_lease_token or j.input_version is distinct from v.input_version or j.original_hash is distinct from v.original_hash then
  raise exception 'Job changed or lease unavailable.' using errcode='PT409';
 end if;
 select * into a from public.sos_ai_assessments where job_id=j.id;
 if a.id is not null then
  if a.result is distinct from p_result then raise exception 'Saved result is immutable.' using errcode='PT409'; end if;
  return jsonb_build_object('state','succeeded','assessment_id',a.id);
 end if;
 if j.state<>'processing' or j.lease_until<=clock_timestamp() then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
 if jsonb_typeof(p_result) is distinct from 'object' or octet_length(p_result::text)>65536
  or jsonb_typeof(p_result->'assessment') is distinct from 'object'
  or jsonb_typeof(p_result->'provenance') is distinct from 'object'
  or p_result->'provenance'->>'provider' is distinct from 'openai'
  or p_result->'provenance'->>'schema_version' is distinct from '1'
  or p_result->'provenance'->>'prompt_version' is distinct from j.prompt_version
  or coalesce(p_result->'provenance'->>'input_hash','') !~ '^[a-f0-9]{64}$'
  or p_result->'evidence_bundle' is distinct from j.evidence_bundle
  or jsonb_typeof(p_result->'assessment'->'summary') is distinct from 'string' then
  raise exception 'Invalid validated analysis envelope.' using errcode='22023';
 end if;
 foreach key in array array['reported_facts','conflicts','unknowns','clarification_questions','context_assessment','resource_recommendations','limitations'] loop
  if jsonb_typeof(p_result->'assessment'->key) is distinct from 'array' or jsonb_array_length(p_result->'assessment'->key)>50 then
   raise exception 'Invalid analysis arrays.' using errcode='22023'; end if;
 end loop;
 known := array['report:description','report:emergency','report:water_level','report:reported_urgency','report:people','report:extra_help'];
 select known || coalesce(array_agg(e->>'id'),'{}'::text[]) into known from jsonb_array_elements(j.evidence_bundle->'items') e;
 foreach key in array array['reported_facts','conflicts','context_assessment','resource_recommendations'] loop
  for item in select value from jsonb_array_elements(p_result->'assessment'->key) loop
   if jsonb_typeof(item->'evidence_ids') is distinct from 'array' or jsonb_array_length(item->'evidence_ids')=0 then
    raise exception 'Analysis must cite supplied evidence.' using errcode='22023'; end if;
   for cited in select jsonb_array_elements_text(item->'evidence_ids') loop
    if not (cited=any(known)) then raise exception 'Unknown evidence reference.' using errcode='22023'; end if;
   end loop;
   if item ? 'excerpts' then
    if jsonb_typeof(item->'excerpts') is distinct from 'array' then raise exception 'Invalid excerpts.' using errcode='22023'; end if;
    for cited in select jsonb_array_elements_text(item->'excerpts') loop
     if length(cited)=0 or position(cited in (j.report->>'description'))=0 then raise exception 'Excerpt not supplied by report.' using errcode='22023'; end if;
    end loop;
   end if;
  end loop;
 end loop;
 insert into public.sos_ai_assessments(job_id,reference,input_version,result)
  values(j.id,j.reference,j.input_version,p_result) returning * into a;
 update public.sos_ai_jobs set state='succeeded',lease_until=null,updated_at=clock_timestamp() where id=j.id;
 return jsonb_build_object('state','succeeded','assessment_id',a.id);
end $$;

create function public.get_sos_ai_assessment(p_reference uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare j public.sos_ai_jobs%rowtype; a public.sos_ai_assessments%rowtype; v integer;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 select input_version into v from public.sos_ai_input_versions where reference=p_reference;
 select * into j from public.sos_ai_jobs where reference=p_reference and input_version=v order by created_at desc limit 1;
 if j.id is null then return jsonb_build_object('state','unavailable','input_version',v,'assessment_id',null,'assessment',null,'provenance',null,'evidence_bundle',null,'resources_reviewed',false,'evidence_stale',false,'error_code','not_processed'); end if;
 select * into a from public.sos_ai_assessments where job_id=j.id;
 return jsonb_build_object('state',j.state,'input_version',j.input_version,'assessment_id',a.id,
  'assessment',a.result->'assessment','provenance',a.result->'provenance','evidence_bundle',j.evidence_bundle,
  'resources_reviewed',exists(select 1 from public.sos_ai_resource_reviews where assessment_id=a.id),
  'evidence_stale',public.sos_ai_evidence_stale(j.evidence_bundle),'error_code',j.error_code);
end $$;

create function public.review_sos_ai_resources(p_assessment_id uuid,p_review_note text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a public.sos_ai_assessments%rowtype; review public.sos_ai_resource_reviews%rowtype;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 if length(coalesce(p_review_note,''))>1000 then raise exception 'Review note too long.' using errcode='22023'; end if;
 perform 1 from public.citizen_sos_requests where reference=(select reference from public.sos_ai_assessments where id=p_assessment_id) for update;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.reference=a1.reference and v.input_version=a1.input_version
  join public.sos_ai_jobs j on j.id=a1.job_id and j.state='succeeded' where a1.id=p_assessment_id;
 if a.id is null or public.sos_ai_evidence_stale(a.result->'evidence_bundle') then raise exception 'Assessment changed or evidence expired. Refresh.' using errcode='PT409'; end if;
 insert into public.sos_ai_resource_reviews(assessment_id,reviewer_uid,review_note) values(a.id,auth.jwt()->>'sub',btrim(coalesce(p_review_note,''))) on conflict(assessment_id) do nothing;
 select * into strict review from public.sos_ai_resource_reviews where assessment_id=a.id;
 return jsonb_build_object('assessment_id',a.id,'resources_reviewed',true,'reviewed_at',review.reviewed_at);
end $$;

create function public.get_mission_ai_resources(p_reference uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor text:=auth.jwt()->>'sub'; a public.sos_ai_assessments%rowtype; reviewed timestamptz;
begin
 if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where uid=actor and status='approved')
  or not exists(select 1 from public.sos_mission_assignments m join public.citizen_sos_requests r on r.reference=m.reference
   where m.reference=p_reference and m.volunteer_uid=actor and r.status in ('assigned','en_route','assistance_in_progress','completed')) then
  raise exception 'Assigned approved Volunteer access required.' using errcode='42501'; end if;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.reference=a1.reference and v.input_version=a1.input_version
  join public.sos_ai_resource_reviews rr on rr.assessment_id=a1.id where a1.reference=p_reference order by a1.created_at desc limit 1;
 if a.id is null then return jsonb_build_object('state','unavailable','assessment_id',null,'resources','[]'::jsonb,'reviewed_at',null,'generated_at',null,'limitations','[]'::jsonb,'evidence_stale',false); end if;
 select reviewed_at into reviewed from public.sos_ai_resource_reviews where assessment_id=a.id;
 return jsonb_build_object('state','succeeded','assessment_id',a.id,'resources',a.result->'assessment'->'resource_recommendations',
  'reviewed_at',reviewed,'generated_at',a.result->'provenance'->'generated_at','limitations',a.result->'assessment'->'limitations',
  'evidence_stale',public.sos_ai_evidence_stale(a.result->'evidence_bundle'));
end $$;

create function public.get_area_ai_briefing(p_area_id text,p_audience text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a public.area_ai_briefings%rowtype; actor text:=auth.jwt()->>'sub';
begin
 if p_audience='admin' then
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 elsif p_audience='volunteer' then
  if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where uid=actor and status='approved') then raise exception 'Approved Volunteer access required.' using errcode='42501'; end if;
 else raise exception 'Choose a briefing audience.' using errcode='22023'; end if;
 if p_area_id is null or length(p_area_id) not between 1 and 100 then raise exception 'Choose an area.' using errcode='22023'; end if;
 select * into a from public.area_ai_briefings where area_id=p_area_id and audience=p_audience order by generated_at desc limit 1;
 if a.id is null then return jsonb_build_object('state','unavailable','area_id',p_area_id,'area_label',p_area_id,'audience',p_audience,'generated_at',null,'input_window',null,'counts','{}'::jsonb,'summary',null,'outstanding_needs','[]'::jsonb,'monitoring_context','[]'::jsonb,'limitations',jsonb_build_array('No locally generated briefing is available.'),'evidence_stale',false); end if;
 return jsonb_build_object('state','succeeded','area_id',a.area_id,'area_label',a.area_label,'audience',a.audience,
  'generated_at',a.generated_at,'input_window',a.payload->'input_window','counts',a.payload->'counts',
  'summary',a.payload->'summary','outstanding_needs',a.payload->'outstanding_needs','monitoring_context',a.payload->'monitoring_context',
  'limitations',a.payload->'limitations','evidence_stale',a.valid_until<=now());
end $$;

revoke all on function public.enqueue_sos_ai(uuid,jsonb),public.claim_sos_ai_job(uuid[]),public.fail_sos_ai_job(uuid,uuid,text,boolean),public.finish_sos_ai_job(uuid,uuid,jsonb),public.sos_ai_evidence_stale(jsonb) from public,anon,authenticated;
grant execute on function public.enqueue_sos_ai(uuid,jsonb),public.claim_sos_ai_job(uuid[]),public.fail_sos_ai_job(uuid,uuid,text,boolean),public.finish_sos_ai_job(uuid,uuid,jsonb),public.sos_ai_evidence_stale(jsonb) to service_role;
revoke all on function public.get_sos_ai_assessment(uuid),public.review_sos_ai_resources(uuid,text),public.get_mission_ai_resources(uuid),public.get_area_ai_briefing(text,text) from public,anon,authenticated;
grant execute on function public.get_sos_ai_assessment(uuid),public.review_sos_ai_resources(uuid,text),public.get_mission_ai_resources(uuid),public.get_area_ai_briefing(text,text) to authenticated;
notify pgrst,'reload schema';
commit;
$approved_source$]);
commit;
