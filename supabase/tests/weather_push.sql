-- Run after the migration. Everything, including TEST ONLY devices/cache changes,
-- is rolled back. No network requests, worker calls or real push are sent.
begin;
do $test$
declare
  test_uid text := 'TEST-ONLY-weather-push';
  dev uuid; kl_dev uuid; n integer;
  bulletin jsonb;
begin
  -- Prevent real devices from being queued even within this rollback transaction.
  delete from public.citizen_weather_push_preferences;
  delete from public.citizen_weather_push_deliveries;
  insert into public.citizen_push_devices(uid,endpoint,p256dh,auth_key)
    values(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather',repeat('a',87),repeat('a',22)) returning id into dev;
  insert into public.citizen_push_devices(uid,endpoint,p256dh,auth_key)
    values(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather-kl',repeat('a',87),repeat('a',22)) returning id into kl_dev;

  if has_table_privilege('authenticated','public.citizen_weather_push_preferences','SELECT')
    or has_table_privilege('anon','public.citizen_weather_push_deliveries','SELECT')
    or has_function_privilege('authenticated','public.claim_citizen_weather_push_batch()','EXECUTE') then
    raise exception 'Private access grants are too broad';
  end if;
  perform set_config('request.jwt.claims','{}',true);
  begin
    perform public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather','Klang');
    raise exception 'Unauthenticated preference unexpectedly accepted';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',test_uid,'aud','rescuflow',
    'iss','https://securetoken.google.com/rescuflow','email_verified',true)::text,true);
  if not public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather','Klang')
    or not public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather-kl','Kuala Lumpur') then
    raise exception 'Owner town preference failed'; end if;
  begin
    perform public.set_citizen_weather_area('other-uid','https://fcm.googleapis.com/TEST-ONLY-weather','Klang');
    raise exception 'Spoofed UID accepted';
  exception when insufficient_privilege then null; end;
  begin
    perform public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather','UnknownTown');
    raise exception 'Unknown town accepted';
  exception when invalid_parameter_value then null; end;
  if public.citizen_weather_district('Kuala Lumpur')<>'Kuala Lumpur' then raise exception 'KL mismatch'; end if;

  bulletin := jsonb_build_object('title','THUNDERSTORMS WARNING','detail','TEST ONLY statewide warning',
    'issuedAt',now()-interval '5 minutes','validFrom',now()-interval '10 minutes',
    'validTo',now()+interval '2 hours','districts',jsonb_build_array('Klang','Kuala Lumpur'));
  update public.weather_forecasts set warnings_fetched_at=now(), selangor_warnings=jsonb_build_array(bulletin,bulletin) where district_id='Ds057';
  if not found then raise exception 'Test requires existing Ds057 cache row'; end if;
  select count(*) into n from public.claim_citizen_weather_push_batch();
  if n<>2 then raise exception 'Expected one warning per Klang/KL device, got %',n; end if;
  if (select count(*) from public.citizen_weather_push_deliveries)<>2 then raise exception 'Duplicate warning receipts'; end if;
  if exists(select 1 from public.claim_citizen_weather_push_batch()) then raise exception 'Concurrent claims not leased'; end if;
  update public.citizen_weather_push_deliveries set delivered_at=now();
  update public.weather_forecasts set warnings_fetched_at=now() where district_id='Ds057';
  perform public.claim_citizen_weather_push_batch();
  if (select count(*) from public.citizen_weather_push_deliveries)<>2 then raise exception 'Refresh duplicated delivered warnings'; end if;

  -- Stale and expired entries never enqueue; future validity never enqueues.
  delete from public.citizen_weather_push_deliveries;
  update public.weather_forecasts set warnings_fetched_at=now()-interval '30 minutes' where district_id='Ds057';
  if exists(select 1 from public.claim_citizen_weather_push_batch()) then raise exception 'Stale cache delivered'; end if;
  update public.weather_forecasts set warnings_fetched_at=now(),selangor_warnings=jsonb_build_array(bulletin||jsonb_build_object('validTo',now()-interval '1 second')) where district_id='Ds057';
  if exists(select 1 from public.claim_citizen_weather_push_batch()) then raise exception 'Expired warning delivered'; end if;
  update public.weather_forecasts set selangor_warnings=jsonb_build_array(bulletin||jsonb_build_object('validFrom',now()+interval '1 hour')) where district_id='Ds057';
  if exists(select 1 from public.claim_citizen_weather_push_batch()) then raise exception 'Future warning delivered'; end if;
  update public.weather_forecasts set selangor_warnings=jsonb_build_array(bulletin) where district_id='Ds057';
  perform public.claim_citizen_weather_push_batch();
  perform public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather','Kajang');
  if exists(select 1 from public.citizen_weather_push_deliveries d where d.device_id=dev and not d.cancelled and d.delivered_at is null) then
    raise exception 'Old-town queued warning not cancelled'; end if;
  -- Moving to another covered town before delivery retargets rather than loses
  -- the pending notification; delivered receipts still never re-enqueue.
  perform public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather','Bandar Baru Klang');
  perform public.claim_citizen_weather_push_batch();
  if not exists(select 1 from public.citizen_weather_push_deliveries d where d.device_id=dev
    and d.area='Bandar Baru Klang' and not d.cancelled and d.delivered_at is null) then
    raise exception 'Undelivered bulletin did not follow selected covered town'; end if;
  if exists(select 1 from public.citizen_weather_push_deliveries d where d.device_id=dev
    and public.citizen_weather_push_is_current(d.id,'Klang')) then
    raise exception 'Old claimed town was still eligible after retarget'; end if;
  perform public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather','Kajang');
  perform public.set_citizen_weather_area(test_uid,'https://fcm.googleapis.com/TEST-ONLY-weather','Bandar Baru Klang');
  perform public.claim_citizen_weather_push_batch();
  if exists(select 1 from public.citizen_weather_push_deliveries d where d.device_id=dev and d.cancelled) then
    raise exception 'Returning to covered town lost undelivered bulletin'; end if;
end $test$;
rollback;
