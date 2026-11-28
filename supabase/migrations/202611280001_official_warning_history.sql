alter table public.weather_forecasts
  add column previous_selangor_warnings jsonb not null default '[]'::jsonb
    check (jsonb_typeof(previous_selangor_warnings) = 'array');

create function public.retain_official_weather_warning_history()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.warnings_fetched_at is not null and new.warnings_fetched_at <= old.warnings_fetched_at then
    new.warnings := old.warnings;
    new.selangor_warnings := old.selangor_warnings;
    new.warnings_fetched_at := old.warnings_fetched_at;
    return new;
  end if;

  -- Keep withdrawn and expired snapshots separate from the active feed.
  select coalesce(jsonb_agg(entry order by entry->>'validTo' desc, entry), '[]'::jsonb)
    into new.previous_selangor_warnings
  from (
    select entry
    from (
      select distinct entry
      from jsonb_array_elements(old.previous_selangor_warnings || coalesce(old.selangor_warnings, '[]'::jsonb)) as history(entry)
      where not coalesce(new.selangor_warnings, '[]'::jsonb) @> jsonb_build_array(entry)
    ) as archived
    order by entry->>'validTo' desc, entry
    limit 100
  ) as recent;
  return new;
end;
$$;

create trigger retain_official_weather_warning_history
before update of warnings_fetched_at on public.weather_forecasts
for each row execute function public.retain_official_weather_warning_history();
