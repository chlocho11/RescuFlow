begin;
create table public.rescue_route_budget (
  utc_day date primary key,
  requests integer not null check (requests between 1 and 100)
);
create table public.rescue_route_cooldown (
  reference uuid references public.citizen_sos_requests on delete cascade,
  audience text not null,
  requested_at timestamptz not null,
  origin_lat double precision not null,
  origin_lng double precision not null,
  primary key (reference, audience)
);
alter table public.rescue_route_budget enable row level security;
alter table public.rescue_route_cooldown enable row level security;
revoke all on public.rescue_route_budget, public.rescue_route_cooldown from public, anon, authenticated;

create function public.reserve_rescue_route(p_reference uuid, p_actor_uid text, p_has_estimate boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor text := p_actor_uid;
  audience text;
  day_key date := (now() at time zone 'UTC')::date;
  pickup jsonb;
  fix public.sos_live_locations%rowtype;
  owner_uid text;
  assigned_uid text;
begin
  select r.uid, a.volunteer_uid, r.original->'location'->'point'
    into owner_uid, assigned_uid, pickup
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.reference = r.reference
    join public.volunteer_applications v on v.uid = a.volunteer_uid and v.status = 'approved'
    where r.reference = p_reference and r.status in ('assigned','en_route','assistance_in_progress');
  if actor is null or not found then return jsonb_build_object('state','unavailable'); end if;
  audience := case when actor = owner_uid then 'citizen' when actor = assigned_uid then 'volunteer'
    when exists (select 1 from public.sos_reviewers where uid = actor) then 'admin' end;
  if audience is null then return jsonb_build_object('state','unavailable'); end if;
  select * into fix from public.sos_live_locations
    where reference = p_reference and participant = 'volunteer'
      and observed_at > now() - interval '30 seconds' and accuracy <= 200;
  if not found or pickup is null then return jsonb_build_object('state','waiting_for_gps'); end if;

  insert into public.rescue_route_cooldown as c values (p_reference, audience, now(), fix.latitude, fix.longitude)
    on conflict on constraint rescue_route_cooldown_pkey do update set requested_at = excluded.requested_at,
      origin_lat = excluded.origin_lat, origin_lng = excluded.origin_lng
    where c.requested_at <= now() - interval '60 seconds'
      and (not p_has_estimate or c.requested_at <= now() - interval '3 minutes'
        or abs(c.origin_lat - excluded.origin_lat) >= 0.001
        or abs(c.origin_lng - excluded.origin_lng) >= 0.001);
  if not found then return jsonb_build_object('state', case when p_has_estimate then 'unchanged' else 'cooldown' end); end if;
  insert into public.rescue_route_budget as b values (day_key, 1)
    on conflict (utc_day) do update set requests = b.requests + 1 where b.requests < 100;
  if not found then return jsonb_build_object('state','daily_limit'); end if;
  return jsonb_build_object('state','reserved', 'origin', jsonb_build_object('lat', fix.latitude, 'lng', fix.longitude),
    'destination', pickup);
end;
$$;
revoke all on function public.reserve_rescue_route(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.reserve_rescue_route(uuid, text, boolean) to service_role;

create function public.read_rescue_route_positions(p_reference uuid)
returns table(participant text, latitude double precision, longitude double precision,
  accuracy double precision, observed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select l.participant, l.latitude, l.longitude, l.accuracy, l.observed_at
  from public.sos_live_locations l
  join public.citizen_sos_requests r on r.reference = l.reference
  join public.sos_mission_assignments a on a.reference = r.reference
  join public.volunteer_applications v on v.uid = a.volunteer_uid and v.status = 'approved'
  where l.reference = p_reference
    and r.status in ('assigned','en_route','assistance_in_progress')
    and l.observed_at > now() - interval '90 seconds'
    and (public.firebase_owner(r.uid) or public.firebase_owner(a.volunteer_uid));
$$;
revoke all on function public.read_rescue_route_positions(uuid) from public, anon, authenticated;
grant execute on function public.read_rescue_route_positions(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
