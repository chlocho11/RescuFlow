create table public.location_forecast_cache (
  area text primary key,
  forecast jsonb,
  refresh_token uuid not null,
  refresh_after timestamptz not null
);

alter table public.location_forecast_cache enable row level security;
revoke all on public.location_forecast_cache from public, anon, authenticated;
grant select, insert, update on public.location_forecast_cache to service_role;

create function public.claim_location_forecast_refresh(location_name text)
returns uuid
language sql
set search_path = ''
as $$
  insert into public.location_forecast_cache as cache (area, refresh_token, refresh_after)
  values (location_name, gen_random_uuid(), greatest(
    date_bin('15 minutes', clock_timestamp(), timestamptz '2000-01-01') + interval '15 minutes',
    clock_timestamp() + interval '20 seconds'
  ))
  on conflict (area) do update
    set refresh_token = excluded.refresh_token, refresh_after = excluded.refresh_after
    where cache.refresh_after <= clock_timestamp()
  returning refresh_token;
$$;

revoke all on function public.claim_location_forecast_refresh(text) from public, anon, authenticated;
grant execute on function public.claim_location_forecast_refresh(text) to service_role;
