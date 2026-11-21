begin;

-- Operational town preference only; no device coordinates are collected.
create function public.citizen_weather_district(p_area text) returns text
language sql immutable set search_path = '' as $$
  select case p_area
    when 'Ampang' then 'Hulu Langat'
    when 'Antara Gapi' then 'Hulu Selangor'
    when 'Bagan Nakhoda Omar' then 'Sabak Bernam'
    when 'Bagan Terap' then 'Sabak Bernam'
    when 'Bandar 16 Sierra' then 'Sepang'
    when 'Bandar Baru Bangi' then 'Hulu Langat'
    when 'Bandar Baru Klang' then 'Klang'
    when 'Bandar Baru Kuala Selangor' then 'Kuala Selangor'
    when 'Bandar Baru Lembah Selatan' then 'Sepang'
    when 'Bandar Baru Salak Tinggi' then 'Sepang'
    when 'Bandar Baru Sungai Buloh' then 'Petaling'
    when 'Bandar Bernam Jaya' then 'Hulu Selangor'
    when 'Bandar Bukit Puchong 2' then 'Sepang'
    when 'Bandar Bukit Raja' then 'Klang'
    when 'Bandar Cyber South' then 'Sepang'
    when 'Bandar Damai Perdana' then 'Hulu Langat'
    when 'Bandar Lembah Beringin' then 'Hulu Selangor'
    when 'Bandar Mahkota Banting' then 'Kuala Langat'
    when 'Bandar Mahkota Cheras' then 'Hulu Langat'
    when 'Bandar Nusaputra' then 'Sepang'
    when 'Bandar Serenia' then 'Sepang'
    when 'Bandar Seri Ehsan' then 'Kuala Langat'
    when 'Bandar Sri Damansara' then 'Petaling'
    when 'Bandar Sungai Buaya' then 'Hulu Selangor'
    when 'Bandar Sungai Long' then 'Hulu Langat'
    when 'Bandar Sunsuria' then 'Sepang'
    when 'Bandar Tun Hussein Onn' then 'Hulu Langat'
    when 'Bandar Utama Damansara' then 'Petaling'
    when 'Bangi' then 'Hulu Langat'
    when 'Banting' then 'Kuala Langat'
    when 'Batang Kali' then 'Hulu Selangor'
    when 'Batu' then 'Gombak'
    when 'Batu 18 Hulu Langat' then 'Hulu Langat'
    when 'Batu Arang' then 'Gombak'
    when 'Batu Caves' then 'Gombak'
    when 'Beranang' then 'Hulu Langat'
    when 'Bernam Jaya' then 'Hulu Selangor'
    when 'Bestari Jaya' then 'Kuala Selangor'
    when 'Bukit Beruntung' then 'Hulu Selangor'
    when 'Bukit Sentosa' then 'Hulu Selangor'
    when 'Cyberjaya' then 'Sepang'
    when 'Dengkil' then 'Sepang'
    when 'Gombak Setia' then 'Gombak'
    when 'Hulu Bernam' then 'Hulu Selangor'
    when 'Hulu Langat' then 'Hulu Langat'
    when 'Hulu Yam Bharu' then 'Hulu Selangor'
    when 'Hulu Yam Lama' then 'Hulu Selangor'
    when 'Ijok' then 'Kuala Selangor'
    when 'IOI Resort City' then 'Sepang'
    when 'Jeram' then 'Kuala Selangor'
    when 'Kajang' then 'Hulu Langat'
    when 'Kalumpang' then 'Hulu Selangor'
    when 'Kapar' then 'Klang'
    when 'Kerling' then 'Hulu Selangor'
    when 'Klang' then 'Klang'
    when 'Kota Warisan' then 'Sepang'
    when 'Kuala Kubu Baharu' then 'Hulu Selangor'
    when 'Kuala Lumpur' then 'Kuala Lumpur'
    when 'Kuala Selangor' then 'Kuala Selangor'
    when 'Meru' then 'Klang'
    when 'Morib' then 'Kuala Langat'
    when 'Pasir Panjang' then 'Sabak Bernam'
    when 'Pasir Penambang' then 'Kuala Selangor'
    when 'Pekan Kuala Sungai Buluh' then 'Kuala Selangor'
    when 'Pekan Sungai Buluh' then 'Kuala Selangor'
    when 'Pelabuhan Klang' then 'Klang'
    when 'Petaling Jaya' then 'Petaling'
    when 'Puchong' then 'Petaling'
    when 'Pusat Bandar Klang Utara' then 'Klang'
    when 'Rasa' then 'Hulu Selangor'
    when 'Rawang' then 'Gombak'
    when 'Sabak Bernam' then 'Sabak Bernam'
    when 'Salak' then 'Sepang'
    when 'Saujana KLIA' then 'Sepang'
    when 'Sekinchan' then 'Sabak Bernam'
    when 'Selayang Baru' then 'Gombak'
    when 'Selayang Baru Utara' then 'Gombak'
    when 'Semenyih' then 'Hulu Langat'
    when 'Sepang' then 'Sepang'
    when 'Serendah' then 'Hulu Selangor'
    when 'Seri Kembangan' then 'Petaling'
    when 'Shah Alam' then 'Petaling'
    when 'Sierramas' then 'Gombak'
    when 'Subang Jaya' then 'Petaling'
    when 'Subang Perdana' then 'Petaling'
    when 'Sungai Besar' then 'Sabak Bernam'
    when 'Sungai Buloh' then 'Petaling'
    when 'Sungai Nibong' then 'Sabak Bernam'
    when 'Sungai Pelek' then 'Sepang'
    when 'Sungai Sepintas' then 'Sabak Bernam'
    when 'Taman Melawati' then 'Gombak'
    when 'Tanjung Karang' then 'Kuala Selangor'
    else null end
$$;
revoke all on function public.citizen_weather_district(text) from public, anon, authenticated;

create table public.citizen_weather_push_preferences (
  device_id uuid primary key references public.citizen_push_devices(id) on delete cascade,
  area text not null,
  district text not null
);
create table public.citizen_weather_push_deliveries (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.citizen_push_devices(id) on delete cascade,
  warning_key text not null,
  area text not null,
  title text not null,
  valid_to timestamptz not null,
  attempts int not null default 0,
  next_attempt timestamptz not null default now(),
  delivered_at timestamptz,
  cancelled boolean not null default false,
  constraint citizen_weather_delivery_once unique(device_id, warning_key)
);
alter table public.citizen_weather_push_preferences enable row level security;
alter table public.citizen_weather_push_deliveries enable row level security;
revoke all on public.citizen_weather_push_preferences, public.citizen_weather_push_deliveries from public, anon, authenticated;
grant select on public.citizen_weather_push_preferences to service_role;
grant select, update on public.citizen_weather_push_deliveries to service_role;

create function public.set_citizen_weather_area(p_uid text, p_endpoint text, p_area text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare selected_device uuid; selected_district text;
begin
  if not public.firebase_owner(p_uid) then
    raise exception 'Citizen sign-in required' using errcode='42501';
  end if;
  selected_district := public.citizen_weather_district(p_area);
  if selected_district is null then
    raise exception 'Unknown selected town' using errcode='22023';
  end if;
  select id into selected_device from public.citizen_push_devices
    where uid=p_uid and endpoint=p_endpoint for update;
  if selected_device is null then return false; end if;
  insert into public.citizen_weather_push_preferences(device_id, area, district)
    values(selected_device, p_area, selected_district)
    on conflict(device_id) do update set area=excluded.area, district=excluded.district;
  -- A queued warning for the old town must not arrive after changing town.
  update public.citizen_weather_push_deliveries set cancelled=true
    where device_id=selected_device and area<>p_area and delivered_at is null;
  return true;
end $$;
revoke all on function public.set_citizen_weather_area(text,text,text) from public, anon, authenticated;
grant execute on function public.set_citizen_weather_area(text,text,text) to authenticated;

-- The key ignores whitespace and equivalent timestamp encodings. Retain receipts
-- after successful delivery, so each refreshed cache cannot enqueue it again.
create function public.citizen_weather_warning_key(w jsonb) returns text
language sql immutable set search_path = '' as $$
  select md5(jsonb_build_array(
    lower(regexp_replace(trim(w->>'title'), '\s+', ' ', 'g')),
    lower(regexp_replace(trim(w->>'detail'), '\s+', ' ', 'g')),
    extract(epoch from (w->>'issuedAt')::timestamptz),
    extract(epoch from (w->>'validFrom')::timestamptz),
    extract(epoch from (w->>'validTo')::timestamptz))::text)
$$;
revoke all on function public.citizen_weather_warning_key(jsonb) from public, anon, authenticated;

create function public.claim_citizen_weather_push_batch()
returns table(id bigint, device_id uuid, area text, title text, valid_to timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare cache public.weather_forecasts%rowtype;
begin
  select * into cache from public.weather_forecasts where district_id='Ds057';
  -- Delete only expired historical receipts; never re-notify an active bulletin.
  delete from public.citizen_weather_push_deliveries d where d.valid_to<now()-interval '30 days';
  if cache.warnings_fetched_at is null or cache.warnings_fetched_at>now()
    or cache.warnings_fetched_at<=now()-interval '30 minutes'
    or jsonb_typeof(cache.selangor_warnings)<>'array' then return; end if;

  insert into public.citizen_weather_push_deliveries as existing(device_id, warning_key, area, title, valid_to)
  select distinct on (p.device_id, public.citizen_weather_warning_key(w))
    p.device_id, public.citizen_weather_warning_key(w), p.area, w->>'title', (w->>'validTo')::timestamptz
  from public.citizen_weather_push_preferences p
  cross join jsonb_array_elements(cache.selangor_warnings) w
  where (w->'districts') ? p.district
    and (w->>'title') ~* '^(Thunderstorms? Warning|Continuous Rain Warning)'
    and (w->>'issuedAt')::timestamptz<=cache.warnings_fetched_at
    and (w->>'validFrom')::timestamptz<=now()
    and (w->>'validTo')::timestamptz>now()
    and (w->>'validFrom')::timestamptz<(w->>'validTo')::timestamptz
  on conflict on constraint citizen_weather_delivery_once do update
    set area=excluded.area, title=excluded.title, valid_to=excluded.valid_to,
      cancelled=false, next_attempt=now(), attempts=0
    where existing.delivered_at is null and (existing.cancelled or existing.area is distinct from excluded.area);

  return query with due as (
    select d.id from public.citizen_weather_push_deliveries d
    join public.citizen_weather_push_preferences p on p.device_id=d.device_id and p.area=d.area
    where d.delivered_at is null and not d.cancelled and d.attempts<5
      and d.next_attempt<=now() and d.valid_to>now()
      and exists(select 1 from jsonb_array_elements(cache.selangor_warnings) w
        where public.citizen_weather_warning_key(w)=d.warning_key and (w->'districts') ? p.district)
    order by d.next_attempt,d.id limit 20 for update of d skip locked
  ) update public.citizen_weather_push_deliveries d
    set attempts=d.attempts+1,next_attempt=now()+interval '2 minutes'
    from due where d.id=due.id
    returning d.id,d.device_id,d.area,d.title,d.valid_to,
      least(d.valid_to,cache.warnings_fetched_at+interval '30 minutes');
end $$;
revoke all on function public.claim_citizen_weather_push_batch() from public, anon, authenticated;
grant execute on function public.claim_citizen_weather_push_batch() to service_role;

-- Revalidate the selected town, cancellation, cache freshness and exact bulletin
-- immediately before sending a claimed job across the provider boundary.
create function public.citizen_weather_push_is_current(p_id bigint, p_area text) returns boolean
language sql security definer set search_path = '' as $$
  select exists(select 1 from public.citizen_weather_push_deliveries d
    join public.citizen_weather_push_preferences p on p.device_id=d.device_id and p.area=d.area
    join public.weather_forecasts c on c.district_id='Ds057'
    cross join jsonb_array_elements(c.selangor_warnings) w
    where d.id=p_id and d.area=p_area and d.delivered_at is null and not d.cancelled and d.valid_to>now()
      and c.warnings_fetched_at<=now() and c.warnings_fetched_at>now()-interval '30 minutes'
      and public.citizen_weather_warning_key(w)=d.warning_key and (w->'districts') ? p.district)
$$;
revoke all on function public.citizen_weather_push_is_current(bigint,text) from public, anon, authenticated;
grant execute on function public.citizen_weather_push_is_current(bigint,text) to service_role;
notify pgrst, 'reload schema';
commit;
