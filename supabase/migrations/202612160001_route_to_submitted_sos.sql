begin;

create or replace function public.reserve_rescue_route(p_reference uuid, p_actor_uid text, p_has_estimate boolean default false)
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
  select r.uid, a.volunteer_uid, r.original->'location'->'point'
    into owner_uid, assigned_uid, submitted_point
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.reference = r.reference
    join public.volunteer_applications v on v.uid = a.volunteer_uid and v.status = 'approved'
    where r.reference = p_reference and r.status in ('assigned','en_route','assistance_in_progress')
    for share of r;
  if actor is null or not found then return jsonb_build_object('state','unavailable'); end if;
  audience := case when actor = owner_uid then 'citizen' when actor = assigned_uid then 'volunteer'
    when exists (select 1 from public.sos_reviewers where uid = actor) then 'admin' end;
  if audience is null then return jsonb_build_object('state','unavailable'); end if;
  select * into fix from public.sos_live_locations
    where reference = p_reference and participant = 'volunteer'
      and observed_at > now() - interval '30 seconds' and accuracy <= 200;
  if not found then return jsonb_build_object('state','waiting_for_volunteer_gps'); end if;
  if jsonb_typeof(submitted_point->'lat') is distinct from 'number'
    or jsonb_typeof(submitted_point->'lng') is distinct from 'number' then
    return jsonb_build_object('state','missing_destination');
  end if;
  target_lat := (submitted_point->>'lat')::double precision;
  target_lng := (submitted_point->>'lng')::double precision;
  if abs(target_lat) > 90 or abs(target_lng) > 180 then
    return jsonb_build_object('state','missing_destination');
  end if;
  -- Avoid a meaningless road route when both devices report nearly the same point.
  if power(target_lat - fix.latitude, 2)
    + power((target_lng - fix.longitude) * cos(radians(fix.latitude)), 2) <= power(15.0 / 111195, 2) then
    return jsonb_build_object('state','positions_close');
  end if;

  insert into public.rescue_route_cooldown as c values (p_reference, audience, now(), fix.latitude, fix.longitude, target_lat, target_lng)
    on conflict on constraint rescue_route_cooldown_pkey do update set requested_at = excluded.requested_at,
      origin_lat = excluded.origin_lat, origin_lng = excluded.origin_lng, destination_lat = excluded.destination_lat, destination_lng = excluded.destination_lng
    where c.requested_at <= now() - interval '60 seconds'
      and (not p_has_estimate or c.requested_at <= now() - interval '3 minutes'
        or abs(c.origin_lat - excluded.origin_lat) >= 0.001
        or abs(c.origin_lng - excluded.origin_lng) >= 0.001
        or c.destination_lat is null or c.destination_lng is null
        or abs(c.destination_lat - excluded.destination_lat) >= 0.001
        or abs(c.destination_lng - excluded.destination_lng) >= 0.001);
  if not found then return jsonb_build_object('state', case when p_has_estimate then 'unchanged' else 'cooldown' end); end if;
  insert into public.rescue_route_budget as b values (day_key, 1)
    on conflict (utc_day) do update set requests = b.requests + 1 where b.requests < 100;
  if not found then return jsonb_build_object('state','daily_limit'); end if;
  return jsonb_build_object('state','reserved', 'origin', jsonb_build_object('lat', fix.latitude, 'lng', fix.longitude),
    'destination', jsonb_build_object('lat', target_lat, 'lng', target_lng), 'destinationKind', 'submitted_sos');
end;
$$;


notify pgrst, 'reload schema';
commit;
