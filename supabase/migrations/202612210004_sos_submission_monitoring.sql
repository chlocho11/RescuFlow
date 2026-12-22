begin;
-- Deduplicate published revisions across SOS reports; original reports remain private.
create table public.sos_monitoring_versions (
  source_type text not null check (source_type in ('water','rainfall')),
  snapshot_revision bigint not null,
  snapshot_data jsonb not null,
  published_at timestamptz not null,
  primary key (source_type,snapshot_revision)
);
create table public.sos_submission_monitoring (
  sos_id uuid primary key references public.citizen_sos_requests(sos_id) on delete cascade,
  water_revision bigint,
  rainfall_revision bigint,
  warning_data jsonb,
  warnings_fetched_at timestamptz,
  captured_at timestamptz not null
);
alter table public.sos_monitoring_versions enable row level security;
alter table public.sos_submission_monitoring enable row level security;
revoke all on public.sos_monitoring_versions, public.sos_submission_monitoring from public,anon,authenticated,service_role;

create function public.capture_sos_submission_monitoring() returns trigger
language plpgsql security definer set search_path='' as $$
declare water_rev bigint; rain_rev bigint; warnings jsonb; fetched timestamptz;
begin
  -- A missing or failed capture must never prevent a rescue request being saved.
  with matching as materialized (
    select source_type,snapshot_revision,snapshot_data,published_at
    from public.monitoring_published_snapshots
    where source_type in ('water','rainfall') and published_at <= new.received_at
  ), stored as (
    insert into public.sos_monitoring_versions(source_type,snapshot_revision,snapshot_data,published_at)
    select source_type,snapshot_revision,snapshot_data,published_at from matching
    on conflict (source_type,snapshot_revision) do nothing
  ) select max(snapshot_revision) filter (where source_type='water'),
           max(snapshot_revision) filter (where source_type='rainfall')
      into water_rev,rain_rev from matching;
  begin
    select selangor_warning_data,warnings_fetched_at into warnings,fetched
      from public.weather_forecasts where district_id='Ds057' and warnings_fetched_at <= new.received_at;
  exception when others then
    warnings := null; fetched := null;
  end;
  insert into public.sos_submission_monitoring(sos_id,water_revision,rainfall_revision,warning_data,warnings_fetched_at,captured_at)
    values(new.sos_id,water_rev,rain_rev,warnings,fetched,new.received_at);
  return new;
exception when others then
  return new;
end $$;
revoke all on function public.capture_sos_submission_monitoring() from public,anon,authenticated,service_role;
create trigger sos_capture_monitoring after insert on public.citizen_sos_requests
  for each row execute function public.capture_sos_submission_monitoring();

create function public.get_sos_submission_monitoring(p_job_id uuid,p_lease_token uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare sid uuid; result jsonb;
begin
  select sos_id into sid from public.sos_ai_jobs
    where job_id=p_job_id and lease_token=p_lease_token and job_origin='submission'
      and job_status='processing' and lease_expires_at>clock_timestamp();
  if sid is null then raise exception 'Active job lease required.' using errcode='42501'; end if;
  select jsonb_build_object('water',w.snapshot_data,'rainfall',r.snapshot_data,
    'warnings',s.warning_data,'warnings_fetched_at',s.warnings_fetched_at,'captured_at',s.captured_at)
    into result from public.sos_submission_monitoring s
    left join public.sos_monitoring_versions w on w.source_type='water' and w.snapshot_revision=s.water_revision
    left join public.sos_monitoring_versions r on r.source_type='rainfall' and r.snapshot_revision=s.rainfall_revision
    where s.sos_id=sid;
  return result;
end $$;
revoke all on function public.get_sos_submission_monitoring(uuid,uuid) from public,anon,authenticated;
grant execute on function public.get_sos_submission_monitoring(uuid,uuid) to service_role;
notify pgrst,'reload schema';
commit;
