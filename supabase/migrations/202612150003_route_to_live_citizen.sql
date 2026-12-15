begin;

alter table public.rescue_route_cooldown
  add column destination_lat double precision,
  add column destination_lng double precision;

create or replace function public.reserve_rescue_route(p_reference uuid, p_actor_uid text, p_has_estimate boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor text := p_actor_uid;
  audience text;
  day_key date := (now() at time zone 'UTC')::date;
  citizen_fix public.sos_live_locations%rowtype;
  fix public.sos_live_locations%rowtype;
  owner_uid text;
  assigned_uid text;
begin
  select r.uid, a.volunteer_uid
    into owner_uid, assigned_uid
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
  select * into citizen_fix from public.sos_live_locations
    where reference = p_reference and participant = 'citizen'
      and observed_at > now() - interval '30 seconds' and accuracy <= 200;
  if not found then return jsonb_build_object('state','waiting_for_citizen_gps'); end if;
  -- Avoid a meaningless road route when both devices report nearly the same point.
  if power(citizen_fix.latitude - fix.latitude, 2)
    + power((citizen_fix.longitude - fix.longitude) * cos(radians(fix.latitude)), 2) <= power(15.0 / 111195, 2) then
    return jsonb_build_object('state','positions_close');
  end if;

  insert into public.rescue_route_cooldown as c values (p_reference, audience, now(), fix.latitude, fix.longitude, citizen_fix.latitude, citizen_fix.longitude)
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
    'destination', jsonb_build_object('lat', citizen_fix.latitude, 'lng', citizen_fix.longitude), 'destinationKind', 'citizen_gps');
end;
$$;

create or replace function public.clear_finished_sos_locations()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.sos_live_locations where reference = new.reference;
  delete from public.rescue_route_cooldown where reference = new.reference;
  return null;
end;
$$;

notify pgrst, 'reload schema';
commit;
