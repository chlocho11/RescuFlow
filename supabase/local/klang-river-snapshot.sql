-- Local development only. Run explicitly against the local Supabase stack.
begin;

create table if not exists public.jps_klang_river_observations (
  gauge_id text not null check (gauge_id in ('0232961WL', '3015402', '0220301WL')),
  observed_at timestamptz not null,
  level_m numeric(8, 2),
  source_url text not null,
  retrieved_at timestamptz not null,
  primary key (gauge_id, observed_at)
);

alter table public.jps_klang_river_observations enable row level security;
revoke all on public.jps_klang_river_observations from public, anon, authenticated;
grant select on public.jps_klang_river_observations to anon, authenticated;
drop policy if exists "Read local Klang snapshot" on public.jps_klang_river_observations;
create policy "Read local Klang snapshot" on public.jps_klang_river_observations
  for select to anon, authenticated using (true);

insert into public.jps_klang_river_observations (gauge_id, observed_at, level_m, source_url, retrieved_at)
values
  ('0232961WL', '2026-11-09 21:30+08', 1.02, 'https://publicinfobanjir.water.gov.my/wl-graph/?stationid=27233&lang=en', '2026-11-09 21:52:23+08'),
  ('0232961WL', '2026-11-09 21:45+08', null, 'https://publicinfobanjir.water.gov.my/wl-graph/?stationid=27233&lang=en', '2026-11-09 21:52:23+08'),
  ('3015402', '2026-11-09 21:45+08', 2.51, 'https://publicinfobanjir.water.gov.my/wl-graph/?stationid=DESAKEMUNING&lang=en', '2026-11-09 21:52:23+08'),
  ('0220301WL', '2026-11-09 21:45+08', 0.35, 'https://publicinfobanjir.water.gov.my/wl-graph/?stationid=26558&lang=en', '2026-11-09 21:52:23+08')
on conflict (gauge_id, observed_at) do nothing;

notify pgrst, 'reload schema';
commit;
