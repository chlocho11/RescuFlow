alter table public.weather_forecasts
  add column warnings jsonb not null default '[]'::jsonb check (jsonb_typeof(warnings) = 'array'),
  add column warnings_fetched_at timestamptz;
