begin;
insert into public.citizen_profiles(uid,profile) values('TEST-ONLY-group-user','{}');
insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values
 ('79000000-0000-4000-8000-000000000001','TEST-ONLY-group-user','https://fcm.googleapis.com/TEST-ONLY-group-near',repeat('a',87),repeat('a',22)),
 ('79000000-0000-4000-8000-000000000002','TEST-ONLY-group-user','https://fcm.googleapis.com/TEST-ONLY-group-far',repeat('b',87),repeat('b',22));
insert into public.citizen_weather_push_preferences(device_id,area,district) values
 ('79000000-0000-4000-8000-000000000001','Klang','Klang'),
 ('79000000-0000-4000-8000-000000000002','Tanjung Karang','Kuala Selangor');
insert into public.monitoring_station_catalogue(station_id,kind,station_name,latitude,longitude)
 select 'TEST-ONLY-group-'||n,'water','TEST ONLY Water '||n,t.latitude+(case when n=4 then .12 else .005*n end),t.longitude from public.monitoring_towns t,generate_series(1,4) n where area='Klang';
create function pg_temp.water_row(n int,v numeric,age int) returns jsonb language sql as $$
 select jsonb_build_object('stationId',station_id,'stationName',station_name,'kind','water','lat',latitude,'lng',longitude,'value',v,'observedAt',to_char(now()-age*interval '1 minute','YYYY-MM-DD"T"HH24:MI:SSOF'),'thresholds',jsonb_build_object('alertM',1,'warningM',2,'dangerM',3)) from public.monitoring_station_catalogue where station_id='TEST-ONLY-group-'||n;
$$;
do $$ declare result jsonb; eid uuid; danger_eid uuid; before_count int; begin
 assert not has_function_privilege('authenticated','public.ingest_monitoring_snapshot_stations(text,jsonb)','execute');
 assert not has_function_privilege('service_role','public.ingest_monitoring_snapshot_stations(text,jsonb)','execute');
 assert not has_table_privilege('anon','public.monitoring_group_push_state','select');
 result:=public.ingest_monitoring_snapshot('TEST-ONLY-group-first',jsonb_build_array(pg_temp.water_row(1,2.2,20),pg_temp.water_row(2,2.3,20),pg_temp.water_row(3,3.3,20),pg_temp.water_row(4,4,20)));
 assert (result->>'notifications')::int=1,'first publication groups all nearby stations';
 select id into strict eid from public.app_notification_events where recipient_uid='TEST-ONLY-group-user' and kind='monitoring_water';
 assert (select details->>'grouped'='true' and details->>'totalCount'='3' and details->>'warningCount'='2' and details->>'dangerCount'='1' and (details->>'distanceKm')::float8<=10 from public.app_notification_events where id=eid),'counts/radius';
 assert public.monitoring_app_notification_is_current(eid);
 assert (select count(*)=1 from public.app_notification_deliveries where notification_id=eid),'only selected near device';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-identical',jsonb_build_array(pg_temp.water_row(1,2.2,20)));
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-same-band',jsonb_build_array(pg_temp.water_row(1,2.4,19)));
 assert (select count(*)=1 from public.app_notification_events where recipient_uid='TEST-ONLY-group-user'),'same risk quiet';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-escalate',jsonb_build_array(pg_temp.water_row(1,3.4,18)));
 assert (select count(*)=2 from public.app_notification_events where recipient_uid='TEST-ONLY-group-user'),'danger escalation immediate';
 assert not public.monitoring_app_notification_is_current(eid),'one changed member invalidates whole stored summary';
 select id into strict danger_eid from public.app_notification_events where recipient_uid='TEST-ONLY-group-user' and details->>'totalCount'='1' and severity='danger';
 assert (select cancelled from public.app_notification_deliveries where notification_id=eid),'older unsent summary cancelled';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-normal',jsonb_build_array(pg_temp.water_row(2,0,17)));
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-rewarn',jsonb_build_array(pg_temp.water_row(2,2.2,16)));
 select id into eid from public.app_notification_events where recipient_uid='TEST-ONLY-group-user' order by created_at desc,id desc limit 1;
 assert exists(select 1 from public.app_notification_events e where e.recipient_uid='TEST-ONLY-group-user' and e.severity='warning' and e.details->>'pushEligible'='false'),'warning cooldown retains in-app update';
 assert exists(select 1 from public.app_notification_deliveries where notification_id=danger_eid and not cancelled),'quiet warning cannot cancel pending danger';
 assert public.monitoring_app_notification_is_current(danger_eid),'pending danger remains current';
 assert not exists(select 1 from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id where e.details->>'pushEligible'='false'),'cooldown has no push jobs';
 update public.monitoring_group_push_state set last_pushed_at=now()-interval '61 minutes' where recipient_uid='TEST-ONLY-group-user';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-normal2',jsonb_build_array(pg_temp.water_row(2,0,15)));
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-rewarn2',jsonb_build_array(pg_temp.water_row(2,2.2,14)));
 assert (select count(*)=4 from public.app_notification_events where recipient_uid='TEST-ONLY-group-user');
 assert exists(select 1 from public.app_notification_events e join public.app_notification_deliveries q on q.notification_id=e.id where e.recipient_uid='TEST-ONLY-group-user' and e.severity='warning' and e.details->>'pushEligible'='true'),'warning rearmed after60m';
 before_count:=(select count(*) from public.app_notification_events);
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-stale',jsonb_build_array(pg_temp.water_row(4,4,31)));
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-future',jsonb_build_array(pg_temp.water_row(4,4,-1)));
 perform public.ingest_monitoring_snapshot('TEST-ONLY-group-far',jsonb_build_array(pg_temp.water_row(4,4,10)));
 assert (select count(*)=before_count from public.app_notification_events),'stale/future/far do not notify';
end $$;
create function pg_temp.pps_row(id text,occupancy int,age int) returns jsonb language sql as $$
 select jsonb_build_object('id',id,'name','TEST ONLY PPS '||id,'state','SEL','district','Klang','mukim','Klang','lat',latitude+.005,'lng',longitude,'people',occupancy,'families',1,'occupancyPercent',occupancy,'openedLabel','TEST ONLY','sourceUpdatedAt',now()-age*interval '1 minute','sourceUrl','https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1','disaster','Banjir','active',true) from public.monitoring_towns where area='Klang';
$$;
create function pg_temp.pps_payload(rows jsonb,age int) returns jsonb language sql as $$
 select jsonb_build_object('schemaVersion',1,'retrievedAt',now(),'shelters',rows,'regions',jsonb_build_array(jsonb_build_object('state','SEL','sourceUrl','https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1','sourceUpdatedAt',now()-age*interval '1 minute')));
$$;
do $$ declare r jsonb; eid uuid; n int; begin
 r:=pg_temp.pps_row('90001',50,20);perform public.ingest_monitoring_pps(pg_temp.pps_payload(jsonb_build_array(r),20),true);
 select id into strict eid from public.app_notification_events where recipient_uid='TEST-ONLY-group-user' and kind='pps';
 assert (select details->>'capacity50Count'='1' and details->>'pushEligible'='false' from public.app_notification_events where id=eid);
 assert not exists(select 1 from public.app_notification_deliveries where notification_id=eid),'50% in-app only';
 perform public.ingest_monitoring_pps(pg_temp.pps_payload(jsonb_build_array(pg_temp.pps_row('90001',80,19)),19),true);
 assert exists(select 1 from public.app_notification_events e join public.app_notification_deliveries q on q.notification_id=e.id where e.kind='pps' and e.details->>'capacity80Count'='1'),'80% push';
 perform public.ingest_monitoring_pps(pg_temp.pps_payload(jsonb_build_array(pg_temp.pps_row('90001',100,18)),18),true);
 assert exists(select 1 from public.app_notification_events e join public.app_notification_deliveries q on q.notification_id=e.id where e.kind='pps' and e.severity='danger' and e.details->>'capacity100Count'='1'),'100% immediate';
 n:=(select count(*) from public.app_notification_events);
 perform public.ingest_monitoring_pps(pg_temp.pps_payload(jsonb_build_array(pg_temp.pps_row('90001',100,17)),17),true);
 assert (select count(*)=n from public.app_notification_events),'same PPS band quiet';
 -- Two newly opened centres form one area summary, not two banners.
 perform public.ingest_monitoring_pps(pg_temp.pps_payload(jsonb_build_array(pg_temp.pps_row('90001',100,16),pg_temp.pps_row('90002',20,16),pg_temp.pps_row('90003',20,16)),16),true);
 assert (select count(*)=n+1 from public.app_notification_events);
 assert exists(select 1 from public.app_notification_events where kind='pps' and details->>'openedCount'='2' and details->>'totalCount'='2');
 perform public.ingest_monitoring_pps(pg_temp.pps_payload(jsonb_build_array(pg_temp.pps_row('90001',100,15)),15),false);
 assert (select count(*)=n+1 from public.app_notification_events),'partial list cannot close';
 perform public.ingest_monitoring_pps(pg_temp.pps_payload(jsonb_build_array(pg_temp.pps_row('90001',100,14)),14),true);
 assert exists(select 1 from public.app_notification_events where kind='pps' and details->>'closedCount'='2'),'complete newer closure grouped';
end $$;
rollback;
