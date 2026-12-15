begin;

-- One latest fix per participant and case. Session keys are never returned to reviewers.
create table public.sos_live_locations (
  reference uuid not null references public.citizen_sos_requests on delete cascade,
  participant text not null check (participant in ('citizen', 'volunteer')),
  session_id uuid not null,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  accuracy double precision check (accuracy between 0 and 100000),
  observed_at timestamptz,
  received_at timestamptz not null,
  check (num_nonnulls(latitude, longitude, accuracy, observed_at) in (0, 4)),
  primary key (reference, participant)
);
alter table public.sos_live_locations enable row level security;
revoke all on public.sos_live_locations from public, anon, authenticated;

create function public.share_sos_live_location(
  p_reference uuid, p_participant text, p_session uuid, p_action text,
  p_latitude double precision default null, p_longitude double precision default null,
  p_accuracy double precision default null, p_observed_at timestamptz default null
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  actor text := auth.jwt()->>'sub';
  recorded_at timestamptz;
begin
  if p_session is null or p_participant is null or p_participant not in ('citizen', 'volunteer')
    or p_action is null or p_action not in ('start', 'update', 'stop') then
    raise exception 'Invalid location sharing command.' using errcode = '22023';
  end if;
  if not public.firebase_owner(actor) then
    raise exception 'Verified sign-in is required.' using errcode = '42501';
  end if;
  if p_participant = 'volunteer' then
    perform 1 from public.volunteer_applications where uid = actor and status = 'approved' for share;
    if not found then raise exception 'Volunteer approval is required.' using errcode = '42501'; end if;
  end if;
  -- Serialize with mission completion and other samples for the same case.
  perform 1 from public.citizen_sos_requests r
  where r.reference = p_reference and (
    (p_participant = 'citizen' and r.uid = actor and r.status in
      ('under_review', 'approved', 'assigned', 'en_route', 'assistance_in_progress'))
    or (p_participant = 'volunteer' and r.status in ('assigned', 'en_route', 'assistance_in_progress')
      and exists (select 1 from public.sos_mission_assignments a
        where a.reference = r.reference and a.volunteer_uid = actor))
  ) for update of r;
  if not found then raise exception 'Location sharing is unavailable for this case.' using errcode = '42501'; end if;

  if p_action = 'stop' then
    -- Remove the fix and retain the stopped session ID, so a delayed start
    -- from that session cannot publish a point after a confirmed stop.
    insert into public.sos_live_locations as current_fix
      (reference, participant, session_id, received_at)
      values (p_reference, p_participant, p_session, clock_timestamp())
    on conflict (reference, participant) do update set
      latitude = null, longitude = null, accuracy = null, observed_at = null
    where current_fix.session_id = excluded.session_id and current_fix.observed_at is not null;
    return true;
  end if;

  recorded_at := clock_timestamp();
  if (p_latitude between -90 and 90 and p_longitude between -180 and 180
    and p_accuracy between 0 and 100000
    and p_observed_at between recorded_at - interval '30 seconds' and recorded_at + interval '10 seconds') is not true then
    raise exception 'A recent location with valid coordinates and accuracy is required.' using errcode = '22023';
  end if;

  if p_action = 'start' then
    insert into public.sos_live_locations as current_fix
      values (p_reference, p_participant, p_session, p_latitude, p_longitude, p_accuracy,
        least(p_observed_at, recorded_at), recorded_at)
    on conflict (reference, participant) do update set
      session_id = excluded.session_id, latitude = excluded.latitude, longitude = excluded.longitude,
      accuracy = excluded.accuracy, observed_at = excluded.observed_at, received_at = excluded.received_at
    where (current_fix.observed_at is null and current_fix.session_id <> excluded.session_id)
      or (current_fix.observed_at < excluded.observed_at
        and (current_fix.session_id = excluded.session_id or current_fix.received_at <= recorded_at - interval '5 seconds'));
    return found;
  end if;
  update public.sos_live_locations set
    latitude = p_latitude, longitude = p_longitude, accuracy = p_accuracy,
    observed_at = least(p_observed_at, recorded_at), received_at = recorded_at
    where reference = p_reference and participant = p_participant and session_id = p_session
      and observed_at < least(p_observed_at, recorded_at)
      and received_at <= recorded_at - interval '5 seconds';
  return found;
end;
$$;

create function public.admin_sos_live_locations()
returns table (reference uuid, participant text, latitude double precision, longitude double precision,
  accuracy double precision, observed_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_review_citizen_sos() then
    raise exception 'SOS reviewer access required.' using errcode = '42501';
  end if;
  return query
    select l.reference, l.participant, l.latitude, l.longitude, l.accuracy, l.observed_at
    from public.sos_live_locations l
    join public.citizen_sos_requests r on r.reference = l.reference
    where l.observed_at > now() - interval '90 seconds'
      and r.status in ('under_review', 'approved', 'assigned', 'en_route', 'assistance_in_progress')
      and (l.participant = 'citizen' or (
        r.status in ('assigned', 'en_route', 'assistance_in_progress') and exists (
          select 1 from public.sos_mission_assignments a
          join public.volunteer_applications v on v.uid = a.volunteer_uid and v.status = 'approved'
          where a.reference = r.reference)
      ))
    order by l.observed_at desc limit 200;
end;
$$;

create function public.clear_finished_sos_locations()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.sos_live_locations where reference = new.reference;
  return null;
end;
$$;
create trigger clear_finished_sos_locations after update of status on public.citizen_sos_requests
  for each row when (new.status in ('completed', 'rejected', 'cancelled'))
  execute function public.clear_finished_sos_locations();

create function public.notify_admin_sos_locations()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send('{}'::jsonb, 'locations-changed', 'admin:live-ops', true);
  return null;
exception when others then
  raise warning 'Live location broadcast failed (%)', sqlstate;
  return null;
end;
$$;
create trigger notify_admin_sos_locations after insert or update or delete on public.sos_live_locations
  for each row execute function public.notify_admin_sos_locations();

revoke all on function public.share_sos_live_location(uuid, text, uuid, text, double precision, double precision, double precision, timestamptz),
  public.admin_sos_live_locations(), public.clear_finished_sos_locations(), public.notify_admin_sos_locations() from public, anon, authenticated;
grant execute on function public.share_sos_live_location(uuid, text, uuid, text, double precision, double precision, double precision, timestamptz),
  public.admin_sos_live_locations() to authenticated;
notify pgrst, 'reload schema';
commit;
