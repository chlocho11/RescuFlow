begin;
-- Preparation only: no allowance, extension, secret, endpoint or schedule is
-- activated here. Operators provision an explicit bounded window separately.
create table public.sos_ai_runtime_budgets (
  id text primary key check(id ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  usd numeric not null check(usd between .03 and 100),
  max_calls integer not null check(max_calls between 1 and 10000),
  expires_at timestamptz not null check(isfinite(expires_at)),
  enabled boolean not null default false
);
create table public.sos_ai_runtime_reservations (
  id uuid primary key default gen_random_uuid(),
  budget_id text not null references public.sos_ai_runtime_budgets(id),
  -- Retain the accounting record even when other application data is removed.
  job_id uuid not null unique references public.sos_ai_jobs(id),
  amount numeric not null default .03 check(amount between 0 and .03),
  settled boolean not null default false,
  created_at timestamptz not null default clock_timestamp(),
  check(settled or amount=.03)
);
create index sos_ai_runtime_reservations_budget on public.sos_ai_runtime_reservations(budget_id);
create table public.sos_ai_cloud_wake_settings (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false,
  budget_id text references public.sos_ai_runtime_budgets(id),
  endpoint_secret_name text check(length(endpoint_secret_name) between 1 and 100),
  -- This Vault entry is the project's PUBLIC anon JWT, never the private
  -- Cloud Run dispatch token or a service-role credential. The Edge forwarder
  -- owns private Cloud Run authentication entirely server-side.
  dispatch_token_secret_name text check(length(dispatch_token_secret_name) between 1 and 100),
  last_wake_at timestamptz
);
insert into public.sos_ai_cloud_wake_settings(singleton) values(true);
alter table public.sos_ai_runtime_budgets enable row level security;
alter table public.sos_ai_runtime_reservations enable row level security;
alter table public.sos_ai_cloud_wake_settings enable row level security;
revoke all on public.sos_ai_runtime_budgets,public.sos_ai_runtime_reservations,public.sos_ai_cloud_wake_settings from public,anon,authenticated,service_role;
-- Configuration changes require an explicit trusted operator SQL action.

create function public.read_sos_ai_runtime_budget(p_budget_id text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare b public.sos_ai_runtime_budgets%rowtype; spent numeric; calls integer;
begin
  select * into b from public.sos_ai_runtime_budgets where id=p_budget_id;
  if not found then
    return jsonb_build_object('available',false,'enabled',false,'limit_usd','0',
      'committed_usd','0','attempts',0,'max_calls',0,'expires_at',null);
  end if;
  select coalesce(sum(amount),0),count(*)::integer into spent,calls
    from public.sos_ai_runtime_reservations where budget_id=b.id;
  return jsonb_build_object('available',b.enabled and b.expires_at>clock_timestamp()
    and calls<b.max_calls and spent+.03<=b.usd,'enabled',b.enabled,
    'limit_usd',b.usd::text,'committed_usd',spent::text,'attempts',calls,
    'max_calls',b.max_calls,'expires_at',b.expires_at);
end $$;

create function public.reserve_sos_ai_runtime_call(p_budget_id text,p_job_id uuid,p_lease_token uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare b public.sos_ai_runtime_budgets%rowtype; j public.sos_ai_jobs%rowtype;
  r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; reservation uuid;
begin
  -- Serializes all replicas sharing an allowance, including settlement releases.
  select * into b from public.sos_ai_runtime_budgets where id=p_budget_id for update;
  if not found or not (public.read_sos_ai_runtime_budget(p_budget_id)->>'available')::boolean then
    raise exception 'Runtime allowance unavailable.' using errcode='PT409';
  end if;
  -- Existing application commands use report -> job ordering.
  select * into r from public.citizen_sos_requests where reference=(select reference from public.sos_ai_jobs where id=p_job_id) for update;
  select * into j from public.sos_ai_jobs where id=p_job_id for update;
  select * into v from public.sos_ai_input_versions where reference=r.reference;
  if r.reference is null or r.status is distinct from 'under_review' or j.id is null
    or j.origin is distinct from 'submission' or j.state is distinct from 'processing'
    or j.attempts is distinct from 1 or j.lease_token is distinct from p_lease_token
    or j.lease_token is null or j.lease_until is null or j.lease_until<=clock_timestamp()
    or b.expires_at<=clock_timestamp()
    or j.evidence_sealed_at is null or j.input_version is distinct from v.input_version
    or j.original_hash is distinct from v.original_hash then
    raise exception 'Runtime job unavailable.' using errcode='PT409';
  end if;
  insert into public.sos_ai_runtime_reservations(budget_id,job_id)
    values(b.id,j.id) returning id into reservation;
  return reservation;
end $$;

create function public.settle_sos_ai_runtime_call(p_reservation_id uuid,p_actual_usd numeric) returns void
language plpgsql security definer set search_path='' as $$
declare identity text; reservation public.sos_ai_runtime_reservations%rowtype;
begin
  if p_actual_usd is null or not (p_actual_usd between 0 and .03) then
    raise exception 'Invalid runtime settlement.' using errcode='22023';
  end if;
  select budget_id into identity from public.sos_ai_runtime_reservations where id=p_reservation_id;
  perform 1 from public.sos_ai_runtime_budgets where id=identity for update;
  select * into reservation from public.sos_ai_runtime_reservations where id=p_reservation_id for update;
  if reservation.id is null or reservation.settled then
    raise exception 'Runtime reservation unavailable.' using errcode='PT409';
  end if;
  update public.sos_ai_runtime_reservations set amount=p_actual_usd,settled=true where id=reservation.id;
end $$;

create function public.wake_sos_ai_cloud_runtime() returns bigint
language plpgsql security definer set search_path='' as $$
declare config public.sos_ai_cloud_wake_settings%rowtype; endpoint text; token text; request_id bigint;
  project_ref text; encoded_payload text; claims jsonb;
begin
  select * into config from public.sos_ai_cloud_wake_settings where singleton for update skip locked;
  if not found or not config.enabled or config.budget_id is null
    or config.endpoint_secret_name is null or config.dispatch_token_secret_name is null
    or (config.last_wake_at is not null and config.last_wake_at>clock_timestamp()-interval '5 seconds')
    or not coalesce((select enabled from public.sos_ai_submission_settings where singleton),false)
    or not (public.read_sos_ai_runtime_budget(config.budget_id)->>'available')::boolean then return null; end if;
  if not exists(select 1 from public.sos_ai_jobs j
    join public.citizen_sos_requests r on r.reference=j.reference
    join public.sos_ai_input_versions v on v.reference=j.reference
    where j.origin='submission' and r.status='under_review'
      and j.input_version=v.input_version and j.original_hash=v.original_hash
      and (j.state='queued' or (j.state='processing' and j.lease_until<=clock_timestamp()))) then return null; end if;
  if to_regclass('net.http_request_queue') is null or to_regclass('vault.decrypted_secrets') is null then return null; end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name=$1' into endpoint using config.endpoint_secret_name;
  execute 'select decrypted_secret from vault.decrypted_secrets where name=$1' into token using config.dispatch_token_secret_name;
  if endpoint is null or endpoint !~ '^https://[a-z0-9]{20}[.]supabase[.]co/functions/v1/sos-ai-wake$'
    or token is null or length(token) not between 32 and 4096
    or token !~ '^[A-Za-z0-9_-]+[.][A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$' then return null; end if;
  project_ref=substring(endpoint from '^https://([a-z0-9]{20})[.]supabase[.]co/');
  encoded_payload=split_part(token,'.',2);
  claims=convert_from(decode(translate(encoded_payload,'-_','+/') ||
    repeat('=',(4-length(encoded_payload)%4)%4),'base64'),'UTF8')::jsonb;
  if jsonb_typeof(claims) is distinct from 'object' or claims->>'role' is distinct from 'anon'
    or claims->>'ref' is distinct from project_ref then return null; end if;
  -- Payload inspection prevents accidentally placing a private credential in
  -- pg_net's transport queue. The Edge gateway verifies the JWT signature;
  -- this public anon token is not private Cloud Run authentication.
  -- Leave extension-owned ACLs untouched: the queue contains only this public
  -- credential, a fixed Edge URL and {}. No SOS/identity/location data is sent.
  -- pg_net sends only after transaction commit.
  execute 'select net.http_post(url := $1, headers := $2, body := $3, timeout_milliseconds := 120000)'
    into request_id using endpoint,jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||token),'{}'::jsonb;
  update public.sos_ai_cloud_wake_settings set last_wake_at=clock_timestamp() where singleton;
  return request_id;
exception when others then
  -- Wake is supplementary: never lose the durable original or expose secrets.
  return null;
end $$;

create function public.trigger_sos_ai_cloud_runtime() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.origin='submission' and new.state='queued' then perform public.wake_sos_ai_cloud_runtime(); end if;
  return new;
exception when others then return new;
end $$;
create trigger sos_ai_cloud_runtime_wake after insert on public.sos_ai_jobs
  for each row execute function public.trigger_sos_ai_cloud_runtime();

revoke all on function public.read_sos_ai_runtime_budget(text),public.reserve_sos_ai_runtime_call(text,uuid,uuid),public.settle_sos_ai_runtime_call(uuid,numeric),public.wake_sos_ai_cloud_runtime(),public.trigger_sos_ai_cloud_runtime() from public,anon,authenticated,service_role;
grant execute on function public.read_sos_ai_runtime_budget(text),public.reserve_sos_ai_runtime_call(text,uuid,uuid),public.settle_sos_ai_runtime_call(uuid,numeric),public.wake_sos_ai_cloud_runtime() to service_role;
notify pgrst,'reload schema';
commit;
