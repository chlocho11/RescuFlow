-- Null means a statewide warning check has yet to succeed.
alter table public.weather_forecasts
  add column selangor_warnings jsonb check (jsonb_typeof(selangor_warnings) = 'array');
