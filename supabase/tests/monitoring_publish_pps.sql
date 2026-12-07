begin;
insert into public.sos_reviewers(uid) values('TEST-ONLY-pps-admin');
insert into public.citizen_profiles(uid,profile) values('TEST-ONLY-pps-citizen','{}');
insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values
 ('78000000-0000-4000-8000-000000000001','TEST-ONLY-pps-citizen','https://fcm.googleapis.com/TEST-ONLY-pps-klang',repeat('a',87),repeat('a',22)),
 ('78000000-0000-4000-8000-000000000002','TEST-ONLY-pps-citizen','https://fcm.googleapis.com/TEST-ONLY-pps-far',repeat('b',87),repeat('b',22));
insert into public.citizen_weather_push_preferences(device_id,area,district) values
 ('78000000-0000-4000-8000-000000000001','Klang','Klang'),
 ('78000000-0000-4000-8000-000000000002','Tanjung Karang','Kuala Selangor');
select set_config('request.jwt.claims','{"role":"service_role","sub":"TEST-ONLY-pps-admin","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
create function pg_temp.publish_pps(shelters jsonb,source_at timestamptz,complete boolean default false) returns jsonb language plpgsql as $$
declare d jsonb; begin
 d:=public.stage_monitoring_snapshot('TEST-ONLY-pps-admin','pps',jsonb_build_object('schemaVersion',1,'retrievedAt',now(),'regions',jsonb_build_array(jsonb_build_object('state','SEL','sourceUrl','https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1','sourceUpdatedAt',source_at)),'shelters',shelters),'[]','{}',complete);
 perform public.publish_monitoring_snapshot('TEST-ONLY-pps-admin',(d->>'id')::uuid,gen_random_uuid()); return d;
end $$;
do $$ declare row jsonb; p jsonb; eid uuid; n int; episode uuid; d jsonb; begin
 row:=jsonb_build_object('id','TEST-ONLY-pps','name','TEST ONLY PPS shelter','state','SEL','district','Klang','mukim','Klang','lat',3.04,'lng',101.45,'people',40,'families',10,'occupancyPercent',40,'openedLabel','TEST ONLY','sourceUpdatedAt',now()-interval '20 minutes','sourceUrl','https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1','disaster','Banjir','active',true);
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '20 minutes',true);
 assert (select count(*)=1 from public.app_notification_events where kind='pps');
 select id into strict eid from public.app_notification_events where kind='pps';
 assert public.monitoring_app_notification_is_current(eid);
 assert (select details->>'change'='opened' and severity is null from public.app_notification_events where id=eid);
 assert (select count(*)=1 from public.app_notification_deliveries where notification_id=eid);
 assert not exists(select 1 from public.app_notification_deliveries where notification_id=eid and device_id='78000000-0000-4000-8000-000000000002');
 -- A newly selected nearby town receives a still-current PPS once.
 insert into public.citizen_profiles(uid,profile) values('TEST-ONLY-pps-late','{}');
 insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values('78000000-0000-4000-8000-000000000003','TEST-ONLY-pps-late','https://fcm.googleapis.com/TEST-ONLY-pps-late',repeat('c',87),repeat('c',22));
 insert into public.citizen_weather_push_preferences(device_id,area,district) values('78000000-0000-4000-8000-000000000003','Klang','Klang');
 assert exists(select 1 from public.app_notification_events where recipient_uid='TEST-ONLY-pps-late' and kind='pps'),'Late town selection queues a fresh PPS';
 delete from public.citizen_weather_push_preferences where device_id='78000000-0000-4000-8000-000000000003';
 delete from public.app_notification_events where recipient_uid='TEST-ONLY-pps-late';
 -- Exact upward bands; repeated/lower occupancy does not notify, lower known
 -- bands rearm a later crossing. Unknown occupancy never rearms as zero.
 row:=row||jsonb_build_object('occupancyPercent',50,'sourceUpdatedAt',now()-interval '19 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '19 minutes',true);
 assert (select count(*)=2 from public.app_notification_events where kind='pps');
 assert exists(select 1 from public.app_notification_events where kind='pps' and details->>'band'='50' and severity is null);
 assert not public.monitoring_app_notification_is_current(eid);
 row:=row||jsonb_build_object('occupancyPercent',70,'sourceUpdatedAt',now()-interval '18 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '18 minutes',true);
 assert (select count(*)=2 from public.app_notification_events where kind='pps');
 row:=row||jsonb_build_object('occupancyPercent',80,'sourceUpdatedAt',now()-interval '17 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '17 minutes',true);
 assert exists(select 1 from public.app_notification_events where kind='pps' and details->>'band'='80' and severity='warning');
 row:=row||jsonb_build_object('occupancyPercent',100,'sourceUpdatedAt',now()-interval '16 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '16 minutes',true);
 assert exists(select 1 from public.app_notification_events where kind='pps' and details->>'band'='100' and severity='danger');
 assert (select count(*)=4 from public.app_notification_events where kind='pps');
 row:=row||jsonb_build_object('occupancyPercent',null,'sourceUpdatedAt',now()-interval '15 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '15 minutes',true);
 assert (select shelter->'occupancyPercent'='null' and band=100 from public.monitoring_pps_observations where station_id='TEST-ONLY-pps');
 row:=row||jsonb_build_object('occupancyPercent',100,'sourceUpdatedAt',now()-interval '14 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '14 minutes',true);
 assert (select count(*)=4 from public.app_notification_events where kind='pps');
 row:=row||jsonb_build_object('occupancyPercent',40,'sourceUpdatedAt',now()-interval '13 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '13 minutes',true);
 row:=row||jsonb_build_object('occupancyPercent',50,'sourceUpdatedAt',now()-interval '12 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '12 minutes',true);
 assert (select count(*)=5 from public.app_notification_events where kind='pps');
 -- Incomplete import cannot infer closure and retains the original source time.
 d:=pg_temp.publish_pps('[]',now()-interval '11 minutes',false);
 assert jsonb_array_length(d->'payload'->'shelters')=1;
 assert (select active and observed_at=now()-interval '12 minutes' from public.monitoring_pps_observations where station_id='TEST-ONLY-pps');
 assert (select count(*)=5 from public.app_notification_events where kind='pps');
 -- Complete but stale regional list cannot infer a fresh closure.
 d:=pg_temp.publish_pps('[]',now()-interval '40 minutes',true);
 assert jsonb_array_length(d->'payload'->'shelters')=1,'Stale complete source must retain public shelter';
 assert (select active from public.monitoring_pps_observations where station_id='TEST-ONLY-pps');
 -- A fresh complete regional list yields precise no-longer-listed wording once.
 perform pg_temp.publish_pps('[]',now()-interval '10 minutes',true);
 assert (select not active from public.monitoring_pps_observations where station_id='TEST-ONLY-pps');
 assert (select count(*)=6 from public.app_notification_events where kind='pps');
 select id into strict eid from public.app_notification_events where kind='pps' and details->>'change'='closed';
 assert (select title='PPS no longer listed as open' and severity is null from public.app_notification_events where id=eid);
 assert public.monitoring_app_notification_is_current(eid);
 perform pg_temp.publish_pps('[]',now()-interval '9 minutes',true);
 assert (select count(*)=6 from public.app_notification_events where kind='pps');
 -- Reopening rearms lifecycle and capacity transitions.
 row:=row||jsonb_build_object('occupancyPercent',null,'sourceUpdatedAt',now()-interval '8 minutes');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '8 minutes',true);
 assert (select count(*)=7 from public.app_notification_events where kind='pps');
 assert not public.monitoring_app_notification_is_current(eid);
 -- Selected-town changes invalidate an installation, preserving other devices.
 select e.id into strict eid from public.app_notification_events e join public.monitoring_pps_observations o on o.episode_id::text=e.details->>'episodeId' where e.kind='pps';
 update public.citizen_weather_push_preferences set area='Tanjung Karang',district='Kuala Selangor' where device_id='78000000-0000-4000-8000-000000000001';
 assert not public.monitoring_app_notification_is_current(eid);
 update public.citizen_weather_push_preferences set area='Klang',district='Klang' where device_id='78000000-0000-4000-8000-000000000001';
 assert public.monitoring_app_notification_is_current(eid);
 assert exists(select 1 from public.app_notification_deliveries q where notification_id=eid and device_id='78000000-0000-4000-8000-000000000001' and not cancelled and public.app_notification_push_is_current(q.id));
 -- Future/stale or older rows cannot issue a fresh notification.
 select count(*) into n from public.app_notification_events where kind='pps';
 row:=row||jsonb_build_object('occupancyPercent',100,'sourceUpdatedAt',now()+interval '1 minute');
 perform pg_temp.publish_pps(jsonb_build_array(row),now(),true);
 assert (select count(*)=n from public.app_notification_events where kind='pps');
 row:=row||jsonb_build_object('id','TEST-ONLY-pps-stale','sourceUpdatedAt',now()-interval '2 hours');
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '2 hours',false);
 assert (select count(*)=n from public.app_notification_events where kind='pps');
end $$;
-- First known high occupancy must surface the highest crossed capacity band.
do $$ declare row jsonb; begin
 row:=jsonb_build_object('id','TEST-ONLY-pps-first80','name',repeat('x',200),'state','SEL','district','Klang','mukim','Klang','lat',3.04,'lng',101.45,'people',80,'families',20,'occupancyPercent',80,'openedLabel','TEST ONLY','sourceUpdatedAt',now()-interval '1 minute','sourceUrl','https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1','disaster','Banjir','active',true);
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '1 minute',false);
 assert exists(select 1 from public.app_notification_events where kind='pps' and details->>'stationId'='TEST-ONLY-pps-first80' and details->>'change'='capacity' and details->>'band'='80' and severity='warning'),'First known80 must warn';
 row:=row||jsonb_build_object('id','TEST-ONLY-pps-first100','occupancyPercent',100);
 perform pg_temp.publish_pps(jsonb_build_array(row),now()-interval '1 minute',false);
 assert exists(select 1 from public.app_notification_events where kind='pps' and details->>'stationId'='TEST-ONLY-pps-first100' and details->>'change'='capacity' and details->>'band'='100' and severity='danger'),'First known100 must show Danger';
end $$;
rollback;
