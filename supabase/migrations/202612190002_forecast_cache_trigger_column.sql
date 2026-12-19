begin;
-- Correct only the forecast-cache branch missed by the descriptive column rename.
-- Preserve the existing function body, owner, security mode, search_path and ACL.
do $repair$
declare routine regprocedure := to_regprocedure('public.refresh_local_weather_cache()'); source text; definition text;
begin
 if routine is null then raise exception 'Forecast cache trigger function missing'; end if;
 select prosrc into source from pg_proc where oid=routine;
 if md5(source) <> '2c0bcebfc33763d6da493d5c9ac3a731' then
   raise exception 'Unexpected forecast cache trigger revision; review before applying';
 end if;
 if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='location_forecast_cache' and column_name='area_name') then
   raise exception 'Renamed forecast area column missing';
 end if;
 definition := pg_get_functiondef(routine);
 execute replace(definition, 'queue_rain_forecast_events(new.area);', 'queue_rain_forecast_events(new.area_name);');
end $repair$;
commit;
