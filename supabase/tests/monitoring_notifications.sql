-- Run only against an isolated local PostgreSQL database after migrations 0001/0002.
-- All TEST ONLY fixtures are rolled back; no HTTP sender or external service is invoked.
begin;

do $$ begin
  assert not has_function_privilege('authenticated','public.ingest_monitoring_snapshot(text,jsonb)','execute');
  assert not has_function_privilege('anon','public.ingest_monitoring_snapshot(text,jsonb)','execute');
  assert not has_table_privilege('authenticated','public.monitoring_station_observations','select');
  assert not has_table_privilege('anon','public.monitoring_station_catalogue','select');
end $$;

insert into public.citizen_profiles(uid,profile) values ('TEST-ONLY-monitoring-citizen','{}');
insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values
 ('77000000-0000-4000-8000-000000000001','TEST-ONLY-monitoring-citizen','https://fcm.googleapis.com/TEST-ONLY-monitoring-klang',repeat('a',87),repeat('a',22)),
 ('77000000-0000-4000-8000-000000000002','TEST-ONLY-monitoring-citizen','https://fcm.googleapis.com/TEST-ONLY-monitoring-distant',repeat('b',87),repeat('b',22));
insert into public.citizen_weather_push_preferences(device_id,area,district) values
 ('77000000-0000-4000-8000-000000000001','Klang','Klang'),
 ('77000000-0000-4000-8000-000000000002','Tanjung Karang','Kuala Selangor');

do $test$
declare
  w public.monitoring_station_catalogue%rowtype;
  r public.monitoring_station_catalogue%rowtype;
  row_w jsonb; row_r jsonb; result jsonb; event_id uuid; previous_episode uuid; n integer;
begin
  select * into strict w from public.monitoring_station_catalogue where station_id='jps-DESAKEMUNING';
  select * into strict r from public.monitoring_station_catalogue where station_id='jps-rain-SEL-DESAKEMUNING';
  row_w := jsonb_build_object('stationId',w.station_id,'kind','water','stationName',w.station_name,'lat',w.latitude,'lng',w.longitude,
    'value',3,'observedAt',to_char(now()-interval '10 minutes','YYYY-MM-DD"T"HH24:MI:SSOF'), 'thresholds',jsonb_build_object('alertM',1,'warningM',2,'dangerM',3));
  row_r := jsonb_build_object('stationId',r.station_id,'kind','rainfall','stationName',r.station_name,'lat',r.latitude,'lng',r.longitude,
    'value',11,'observedAt',to_char(now()-interval '10 minutes','YYYY-MM-DD"T"HH24:MI:SSOF'));
  result := public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-first',jsonb_build_array(row_w,row_r));
  assert (result->>'accepted')::integer=2;
  select id into strict event_id from public.app_notification_events where recipient_uid='TEST-ONLY-monitoring-citizen' and kind='monitoring_water';
  assert public.monitoring_app_notification_is_current(event_id);
  assert (select severity='danger' from public.app_notification_events where id=event_id);
  assert (select count(*)=1 from public.app_notification_deliveries where notification_id=event_id);
  assert not exists(select 1 from public.app_notification_deliveries where notification_id=event_id and device_id='77000000-0000-4000-8000-000000000002');
  select episode_id into previous_episode from public.monitoring_station_observations where station_id=w.station_id;
  -- Same snapshot retry is idempotent, and a later same-status observation keeps the episode.
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-first',jsonb_build_array(row_w,row_r));
  assert (select count(*)=2 from public.app_notification_events where recipient_uid='TEST-ONLY-monitoring-citizen' and kind like 'monitoring_%');
  row_w := jsonb_set(jsonb_set(row_w,'{value}','3.2'),'{observedAt}',to_jsonb(to_char(now()-interval '9 minutes','YYYY-MM-DD"T"HH24:MI:SSOF')));
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-same',jsonb_build_array(row_w));
  assert (select episode_id=previous_episode from public.monitoring_station_observations where station_id=w.station_id);
  assert (select count(*)=1 from public.app_notification_events where recipient_uid='TEST-ONLY-monitoring-citizen' and kind='monitoring_water');
  -- Rainfall boundary: 30 stays Warning; over30 becomes Danger.
  row_r := jsonb_set(jsonb_set(row_r,'{value}','30'),'{observedAt}',to_jsonb(to_char(now()-interval '8 minutes','YYYY-MM-DD"T"HH24:MI:SSOF')));
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-rain-30',jsonb_build_array(row_r));
  assert (select severity='warning' from public.monitoring_station_observations where station_id=r.station_id);
  row_r := jsonb_set(jsonb_set(row_r,'{value}','30.1'),'{observedAt}',to_jsonb(to_char(now()-interval '7 minutes','YYYY-MM-DD"T"HH24:MI:SSOF')));
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-rain-danger',jsonb_build_array(row_r));
  assert (select severity='danger' from public.monitoring_station_observations where station_id=r.station_id);
  -- A confirmed normal reading clears active notification and rearms the next crossing.
  row_w := jsonb_set(jsonb_set(row_w,'{value}','0'),'{observedAt}',to_jsonb(to_char(now()-interval '6 minutes','YYYY-MM-DD"T"HH24:MI:SSOF')));
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-clear',jsonb_build_array(row_w));
  assert not public.monitoring_app_notification_is_current(event_id);
  row_w := jsonb_set(jsonb_set(row_w,'{value}','3'),'{observedAt}',to_jsonb(to_char(now()-interval '5 minutes','YYYY-MM-DD"T"HH24:MI:SSOF')));
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-rearm',jsonb_build_array(row_w));
  assert (select episode_id<>previous_episode from public.monitoring_station_observations where station_id=w.station_id);
  -- Future and null observations are ignored without erasing valid current observations.
  result := public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-future',jsonb_build_array(jsonb_set(row_w,'{observedAt}',to_jsonb(to_char(now()+interval '1 minute','YYYY-MM-DD"T"HH24:MI:SSOF')))));
  assert (result->>'ignored')::integer=1;
  result := public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-null',jsonb_build_array(jsonb_set(row_w,'{value}','null')));
  assert (result->>'ignored')::integer=1;
  result := public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-sentinel',jsonb_build_array(jsonb_set(jsonb_set(row_w,'{value}','-9999'),'{observedAt}',to_jsonb(now()-interval '4 minutes'))));
  assert (result->>'ignored')::integer=1,'Source sentinel is not a measurement';
  -- Identity, duplicate source rows and contradictory snapshot reuse are rejected atomically.
  begin
    perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-wrong',jsonb_build_array(jsonb_set(row_w,'{stationName}','"Wrong identity"')));
    assert false,'Expected bad identity rejection';
  exception when sqlstate '22023' then null; end;
  begin
    perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-duplicate',jsonb_build_array(row_w,row_w));
    assert false,'Expected duplicate rejection';
  exception when sqlstate '22023' then null; end;
  begin
    perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-first',jsonb_build_array(row_w));
    assert false,'Expected reused snapshot rejection';
  exception when sqlstate 'PT409' then null; end;
  -- Old-area receipts become ineligible after all relevant device preferences change.
  update public.citizen_weather_push_preferences set area='Tanjung Karang',district='Kuala Selangor' where device_id='77000000-0000-4000-8000-000000000001';
  select count(*) into n from public.app_notification_events e where recipient_uid='TEST-ONLY-monitoring-citizen' and public.monitoring_app_notification_is_current(e.id);
  assert n=0;
  -- Returning to an active town re-enables only its cancelled, undelivered row.
  select e.id into strict event_id from public.app_notification_events e
    join public.monitoring_station_observations o on e.details->>'episodeId'=o.episode_id::text
    where e.kind='monitoring_water' and e.area='Klang';
  update public.app_notification_deliveries set attempts=2 where notification_id=event_id and device_id='77000000-0000-4000-8000-000000000001';
  update public.citizen_weather_push_preferences set area='Klang',district='Klang' where device_id='77000000-0000-4000-8000-000000000001';
  assert exists(select 1 from public.app_notification_deliveries d where d.notification_id=event_id and d.device_id='77000000-0000-4000-8000-000000000001'
    and not d.cancelled and d.attempts=2 and public.app_notification_push_is_current(d.id)),'Returning town resumes pending current alert without resetting attempts';
  update public.app_notification_deliveries set delivered_at=now() where notification_id=event_id and device_id='77000000-0000-4000-8000-000000000001';
  update public.citizen_weather_push_preferences set area='Tanjung Karang',district='Kuala Selangor' where device_id='77000000-0000-4000-8000-000000000001';
  update public.citizen_weather_push_preferences set area='Klang',district='Klang' where device_id='77000000-0000-4000-8000-000000000001';
  assert (select count(*)=1 and bool_and(delivered_at is not null) from public.app_notification_deliveries where notification_id=event_id and device_id='77000000-0000-4000-8000-000000000001'),'Delivered active episodes are not sent again';
end;
$test$;
-- Freshness, source-failure isolation, threshold validation and late opt-in.
do $edge$
declare
  w public.monitoring_station_catalogue%rowtype;
  r public.monitoring_station_catalogue%rowtype;
  water jsonb; rain jsonb; response jsonb; episode uuid; prior_time timestamptz; n integer; event uuid;
begin
  select * into strict w from public.monitoring_station_catalogue where station_id='jps-DESAKEMUNING';
  select * into strict r from public.monitoring_station_catalogue where station_id='jps-rain-SEL-DESAKEMUNING';
  water:=jsonb_build_object('stationId',w.station_id,'kind',w.kind,'stationName',w.station_name,'lat',w.latitude,'lng',w.longitude,
    'value',2,'observedAt',now()-interval '4 minutes','thresholds',jsonb_build_object('alertM',1,'warningM',2,'dangerM',3));
  rain:=jsonb_build_object('stationId',r.station_id,'kind',r.kind,'stationName',r.station_name,'lat',r.latitude,'lng',r.longitude,
    'value',10.9,'observedAt',now()-interval '4 minutes');
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-warning',jsonb_build_array(water,rain));
  assert (select severity='warning' from public.monitoring_station_observations where station_id=w.station_id),'Water Warning starts at own threshold';
  assert (select severity is null from public.monitoring_station_observations where station_id=r.station_id),'Rain below11 does not alert';
  select episode_id,observed_at into episode,prior_time from public.monitoring_station_observations where station_id=w.station_id;
  -- Empty/partial refresh and bad thresholds do not clear a valid other observation.
  response:=public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-empty','[]');
  assert (response->>'accepted')::integer=0;
  response:=public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-bad-thresholds',jsonb_build_array(jsonb_set(water,'{thresholds,warningM}','3')));
  assert (response->>'ignored')::integer=1;
  assert (select episode_id=episode and observed_at=prior_time from public.monitoring_station_observations where station_id=w.station_id);
  response:=public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-negative-rain',jsonb_build_array(jsonb_set(rain,'{value}','-1')));
  assert (response->>'ignored')::integer=1;
  -- New installation opting in catches a currently active episode, exact town only.
  insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values
    ('77000000-0000-4000-8000-000000000003','TEST-ONLY-monitoring-citizen','https://fcm.googleapis.com/TEST-ONLY-monitoring-late',repeat('c',87),repeat('c',22));
  insert into public.citizen_weather_push_preferences(device_id,area,district) values
    ('77000000-0000-4000-8000-000000000003','Klang','Klang');
  select id into strict event from public.app_notification_events e where e.details->>'episodeId'=episode::text and e.kind='monitoring_water';
  assert public.monitoring_app_notification_is_current(event);
  assert exists(select 1 from public.app_notification_deliveries d where d.notification_id=event and d.device_id='77000000-0000-4000-8000-000000000003' and public.app_notification_push_is_current(d.id));
  -- Expired source data is not current even if an event expiry was extended improperly.
  update public.monitoring_station_observations set observed_at=now()-interval '30 minutes' where station_id=w.station_id;
  assert not public.monitoring_app_notification_is_current(event);
  assert not exists(select 1 from public.app_notification_deliveries d where d.notification_id=event and public.app_notification_push_is_current(d.id));
  water:=jsonb_set(water,'{observedAt}',to_jsonb(now()-interval '3 minutes'));
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-after-gap',jsonb_build_array(water));
  assert (select episode_id<>episode from public.monitoring_station_observations where station_id=w.station_id),'Expired gap rearms fresh observation';
  -- Stale readings saved for provenance never generate an active episode.
  update public.monitoring_station_observations set observed_at=now()-interval '40 minutes' where station_id=r.station_id;
  rain:=jsonb_set(jsonb_set(rain,'{value}','50'),'{observedAt}',to_jsonb(now()-interval '31 minutes'));
  perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-stale',jsonb_build_array(rain));
  assert (select severity is null and episode_id is null from public.monitoring_station_observations where station_id=r.station_id);
  -- Invalid identities abort all mutations in a partial batch.
  select observed_at into prior_time from public.monitoring_station_observations where station_id=w.station_id;
  begin
    perform public.ingest_monitoring_snapshot('TEST-ONLY-monitoring-atomic',jsonb_build_array(
      jsonb_set(water,'{observedAt}',to_jsonb(now()-interval '1 minute')),jsonb_set(rain,'{stationId}','"unknown"')));
    assert false,'Expected untrusted identity failure';
  exception when sqlstate '22023' then null; end;
  assert (select observed_at=prior_time from public.monitoring_station_observations where station_id=w.station_id);
  assert not exists(select 1 from public.monitoring_snapshot_ingestions where snapshot_id='TEST-ONLY-monitoring-atomic');
end;
$edge$;
rollback;
