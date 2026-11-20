create table public.weather_forecasts (
  district_id text primary key check (district_id = 'Ds057'),
  forecast jsonb not null check (jsonb_typeof(forecast) = 'array'),
  fetched_at timestamptz not null
);

alter table public.weather_forecasts enable row level security;
revoke all on public.weather_forecasts from public, anon, authenticated;
grant select on public.weather_forecasts to anon, authenticated;
grant select, insert, update on public.weather_forecasts to service_role;
create policy "Public forecast reads" on public.weather_forecasts
  for select to anon, authenticated using (true);
