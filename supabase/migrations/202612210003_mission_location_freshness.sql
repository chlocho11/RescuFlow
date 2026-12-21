begin;

create or replace function public.admin_sos_live_locations()
returns table(
  reference uuid,
  participant text,
  latitude double precision,
  longitude double precision,
  accuracy double precision,
  observed_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_review_citizen_sos() then
    raise exception 'SOS reviewer access required.' using errcode = '42501';
  end if;
  return query
    select l.sos_id, l.participant_role, l.latitude, l.longitude,
      l.accuracy_meters, l.observed_at
    from public.sos_live_locations l
    join public.citizen_sos_requests r on r.sos_id = l.sos_id
    where l.observed_at > now() - interval '1 hour'
      and r.sos_status in (
        'under_review', 'approved', 'assigned', 'en_route',
        'assistance_in_progress'
      )
      and (l.participant_role = 'citizen' or (
        r.sos_status in ('assigned', 'en_route', 'assistance_in_progress')
        and exists (
          select 1
          from public.sos_mission_assignments a
          join public.volunteer_applications v
            on v.firebase_uid = a.volunteer_firebase_uid
            and v.application_status = 'approved'
          where a.sos_id = r.sos_id
        )
      ))
    order by l.observed_at desc
    limit 200;
end;
$$;

create or replace function public.read_rescue_route_positions(p_reference uuid)
returns table(
  participant text,
  latitude double precision,
  longitude double precision,
  accuracy double precision,
  observed_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select l.participant_role, l.latitude, l.longitude,
    l.accuracy_meters, l.observed_at
  from public.sos_live_locations l
  join public.citizen_sos_requests r on r.sos_id = l.sos_id
  join public.sos_mission_assignments a on a.sos_id = r.sos_id
  join public.volunteer_applications v
    on v.firebase_uid = a.volunteer_firebase_uid
    and v.application_status = 'approved'
  where l.sos_id = p_reference
    and r.sos_status in ('assigned', 'en_route', 'assistance_in_progress')
    and l.observed_at > now() - interval '1 hour'
    and (
      public.firebase_owner(r.citizen_firebase_uid)
      or public.firebase_owner(a.volunteer_firebase_uid)
    );
$$;

create or replace function public.reserve_rescue_route(
  p_reference uuid,
  p_actor_uid text,
  p_has_estimate boolean default false
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor text := p_actor_uid;
  audience text;
  day_key date := (now() at time zone 'UTC')::date;
  submitted_point jsonb;
  target_lat double precision;
  target_lng double precision;
  fix public.sos_live_locations%rowtype;
  owner_uid text;
  assigned_uid text;
begin
  select r.citizen_firebase_uid, a.volunteer_firebase_uid,
      r.original_report_data->'location'->'point'
    into owner_uid, assigned_uid, submitted_point
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.sos_id = r.sos_id
    join public.volunteer_applications v
      on v.firebase_uid = a.volunteer_firebase_uid
      and v.application_status = 'approved'
    where r.sos_id = p_reference
      and r.sos_status in ('assigned', 'en_route', 'assistance_in_progress')
    for share of r;
  if actor is null or not found then
    return jsonb_build_object('state', 'unavailable');
  end if;

  audience := case
    when actor = owner_uid then 'citizen'
    when actor = assigned_uid then 'volunteer'
    when exists (
      select 1 from public.sos_reviewers where firebase_uid = actor
    ) then 'admin'
  end;
  if audience is null then
    return jsonb_build_object('state', 'unavailable');
  end if;

  select * into fix
    from public.sos_live_locations
    where sos_id = p_reference
      and participant_role = 'volunteer'
      and observed_at > now() - interval '5 minutes'
      and accuracy_meters <= 200;
  if not found then
    return jsonb_build_object('state', 'waiting_for_volunteer_gps');
  end if;
  if jsonb_typeof(submitted_point->'lat') is distinct from 'number'
    or jsonb_typeof(submitted_point->'lng') is distinct from 'number' then
    return jsonb_build_object('state', 'missing_destination');
  end if;

  target_lat := (submitted_point->>'lat')::double precision;
  target_lng := (submitted_point->>'lng')::double precision;
  if abs(target_lat) > 90 or abs(target_lng) > 180 then
    return jsonb_build_object('state', 'missing_destination');
  end if;
  if power(target_lat - fix.latitude, 2)
    + power((target_lng - fix.longitude) * cos(radians(fix.latitude)), 2)
      <= power(15.0 / 111195, 2) then
    return jsonb_build_object('state', 'positions_close');
  end if;

  insert into public.rescue_route_cooldown as c
    values (
      p_reference, audience, now(), fix.latitude, fix.longitude,
      target_lat, target_lng
    )
    on conflict on constraint rescue_route_cooldown_pkey do update set
      requested_at = excluded.requested_at,
      origin_latitude = excluded.origin_latitude,
      origin_longitude = excluded.origin_longitude,
      destination_latitude = excluded.destination_latitude,
      destination_longitude = excluded.destination_longitude
    where c.requested_at <= now() - interval '60 seconds'
      and (
        not p_has_estimate
        or c.requested_at <= now() - interval '3 minutes'
        or abs(c.origin_latitude - excluded.origin_latitude) >= 0.001
        or abs(c.origin_longitude - excluded.origin_longitude) >= 0.001
        or c.destination_latitude is null
        or c.destination_longitude is null
        or abs(c.destination_latitude - excluded.destination_latitude) >= 0.001
        or abs(c.destination_longitude - excluded.destination_longitude) >= 0.001
      );
  if not found then
    return jsonb_build_object(
      'state', case when p_has_estimate then 'unchanged' else 'cooldown' end
    );
  end if;

  insert into public.rescue_route_budget as b values (day_key, 1)
    on conflict (utc_day) do update
      set request_count = b.request_count + 1
      where b.request_count < 100;
  if not found then
    return jsonb_build_object('state', 'daily_limit');
  end if;

  return jsonb_build_object(
    'state', 'reserved',
    'origin', jsonb_build_object('lat', fix.latitude, 'lng', fix.longitude),
    'destination', jsonb_build_object('lat', target_lat, 'lng', target_lng),
    'destinationKind', 'submitted_sos'
  );
end;
$$;

notify pgrst, 'reload schema';
commit;
