begin;

-- The single verified absent external gauge ID does not weaken other identities.
do $$ declare row jsonb;bad jsonb;begin
 row:=jsonb_build_object('historyKey','27877','gaugeId',null,'retrievedAt',now(),'sourceStatus','unavailable','observedAt',null,'levelM',null,'thresholds',null);
 perform public.validate_monitoring_payload('water',jsonb_build_object('schemaVersion',1,'retrievedAt',now(),'stations',jsonb_build_array(row)));
 for bad in select value from jsonb_array_elements(jsonb_build_array(row-'gaugeId',row||'{"historyKey":"3015001_"}'::jsonb)) loop
 begin
 perform public.validate_monitoring_payload('water',jsonb_build_object('schemaVersion',1,'retrievedAt',now(),'stations',jsonb_build_array(bad)));
 raise exception 'Invalid gauge identity accepted';
 exception when invalid_parameter_value then null;end;
 end loop;
end $$;
insert into public.citizen_profiles(uid,profile) values('TEST-ONLY-risk-user','{}');
insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values
 ('79000000-0000-4000-8000-000000000011','TEST-ONLY-risk-user','https://fcm.googleapis.com/TEST-ONLY-risk-near',repeat('a',87),repeat('a',22)),
 ('79000000-0000-4000-8000-000000000012','TEST-ONLY-risk-user','https://fcm.googleapis.com/TEST-ONLY-risk-other',repeat('b',87),repeat('b',22));
insert into public.citizen_weather_push_preferences(device_id,area,district) values
 ('79000000-0000-4000-8000-000000000011','Subang Jaya','Petaling'),
 ('79000000-0000-4000-8000-000000000012','Klang','Klang');
create function pg_temp.risk_row(id text,v numeric,age int default 20) returns jsonb language sql as $$
 select jsonb_build_object('stationId',station_id,'stationName',station_name,'kind',kind,'lat',latitude,'lng',longitude,'value',v,
 'observedAt',now()-age*interval '1 minute')||case when kind='water' then jsonb_build_object('thresholds',jsonb_build_object('alertM',12,'warningM',13,'dangerM',13.5)) else '{}'::jsonb end
 from public.monitoring_station_catalogue where station_id=id $$;

do $$ declare r jsonb;eid uuid;n int;begin
 assert not has_table_privilege('anon','public.local_flood_risk_state','select');
 assert not has_table_privilege('authenticated','public.local_risk_coverage','insert');
 assert not has_function_privilege('service_role','public.compute_local_flood_risk(text)','execute');
 assert has_function_privilege('anon','public.get_local_flood_risk(text)','execute');
 assert not exists(select 1 from public.local_risk_coverage where station_id in ('jps-3015001_','jps-rain-SEL-3015001_','jps-rain-SEL-3015440_')),'Puchong is excluded';
 assert public.get_local_flood_risk('Klang')->>'level'='unavailable','unsupported town not guessed';
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='unavailable','missing inputs not low';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-normal',jsonb_build_array(pg_temp.risk_row('jps-rain-SEL-USJ1',0),pg_temp.risk_row('jps-rain-SEL-27877',1),pg_temp.risk_row('jps-rain-SEL-27395',2),pg_temp.risk_row('jps-27877',11)));
 r:=public.get_local_flood_risk('Subang Jaya');assert r->>'level'='low','complete normal evidence';assert (r->'rainfall'->>'value')::float8=2,'max area rainfall';
 assert r->'water'->>'stationId'='jps-27877','representative water';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-excluded',jsonb_build_array(pg_temp.risk_row('jps-3015001_',100),pg_temp.risk_row('jps-rain-SEL-3015440_',100)));
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='low','excluded Puchong cannot trigger Subang';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-warning',jsonb_build_array(pg_temp.risk_row('jps-rain-SEL-USJ1',11,19)));
 r:=public.get_local_flood_risk('Subang Jaya');assert r->>'level'='moderate';assert r->>'reasonCode'='heavy_rainfall';
 assert abs((r->>'distanceKm')::float8-public.monitoring_distance_km(3.04384,101.58062,3.042766,101.603832))<.0001,'actual trigger distance';
 select id into strict eid from public.app_notification_events where recipient_uid='TEST-ONLY-risk-user' and kind='flood_risk';
 assert public.app_notification_push_is_current((select id from public.app_notification_deliveries where notification_id=eid));
 assert (select count(*)=1 from public.app_notification_deliveries where notification_id=eid),'only matching town device';
 assert not exists(select 1 from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id where e.area='Subang Jaya' and e.kind in ('monitoring_water','monitoring_rainfall') and not q.cancelled),'no station/risk double push';
 n:=(select count(*) from public.app_notification_events where kind='flood_risk');
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-warning-identical',jsonb_build_array(pg_temp.risk_row('jps-rain-SEL-USJ1',11,19)));
 assert (select count(*)=n from public.app_notification_events where kind='flood_risk'),'unchanged publication quiet';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-high',jsonb_build_array(pg_temp.risk_row('jps-27877',13.5,18)));
 r:=public.get_local_flood_risk('Subang Jaya');assert r->>'level'='high' and r->>'reasonCode'='river_danger';
 assert r->'triggerGaugeIds'='["jps-27877"]'::jsonb,'nearest normal station not distance source';
 assert abs((r->>'distanceKm')::float8-public.monitoring_distance_km(3.04384,101.58062,3.050118,101.608569))<.0001;
 assert not public.local_weather_event_current(eid),'old lower level invalidated';
 assert exists(select 1 from public.app_notification_events e join public.app_notification_deliveries q on q.notification_id=e.id where e.kind='flood_risk' and e.severity='danger' and e.details->>'pushEligible'='true'),'high immediate';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-recover',jsonb_build_array(pg_temp.risk_row('jps-27877',11,17),pg_temp.risk_row('jps-rain-SEL-USJ1',0,17)));
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='low';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-rewarning',jsonb_build_array(pg_temp.risk_row('jps-27877',13,16)));
 assert exists(select 1 from public.app_notification_events where kind='flood_risk' and details->>'pushEligible'='false'),'warning cooldown';
 assert not exists(select 1 from public.app_notification_events e join public.app_notification_deliveries q on q.notification_id=e.id where e.kind='flood_risk' and e.details->>'pushEligible'='false'),'quiet event has no transport';
 perform public.ingest_monitoring_snapshot('TEST-ONLY-risk-combined',jsonb_build_array(pg_temp.risk_row('jps-rain-SEL-USJ1',30.1,15)));
 r:=public.get_local_flood_risk('Subang Jaya');assert r->>'level'='high' and r->>'reasonCode'='rain_and_river';
 -- Freshness at the boundary; direct controlled DB facts avoid mutating real source timestamps.
 update public.monitoring_station_observations set observed_at=now()-interval '30 minutes' where station_id='jps-27877';
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='moderate','stale water cannot support High combination';
 update public.monitoring_station_observations set observed_at=now()+interval '1 minute' where station_id='jps-rain-SEL-USJ1';
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='unavailable','future rain and stale water not low';
end $$;

-- Canonical level follows per-station thresholds, not absolute metres.
do $$ declare r jsonb;begin
 update public.monitoring_station_observations set value=13.5,observed_at=now(),thresholds='{"alertM":20,"warningM":21,"dangerM":22}' where station_id='jps-27877';
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='unavailable','no invented absolute danger threshold with incomplete rain';
 update public.monitoring_station_observations set observed_at=now() where station_id='jps-rain-SEL-USJ1';
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='moderate','rain danger alone only moderate';
 update public.monitoring_station_observations set value=0 where station_id='jps-rain-SEL-USJ1';
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='low','complete zero rainfall valid';
end $$;

-- Fresh applicable official warnings only. Generic storms do not become High.
insert into public.weather_forecasts(district_id,forecast,fetched_at,selangor_warnings,warnings_fetched_at) values('Ds057','[]',now(),jsonb_build_array(jsonb_build_object('title','THUNDERSTORMS WARNING','detail','TEST ONLY','districts',jsonb_build_array('Petaling'),'issuedAt',now(),'validFrom',now()-interval '1 hour','validTo',now()+interval '1 hour')),now());
do $$ begin
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='moderate';
 assert public.get_local_flood_risk('Subang Jaya')->>'distanceKm' is null,'warning-only has no fabricated point';
end $$;
update public.weather_forecasts set selangor_warnings=jsonb_set(selangor_warnings,'{0,title}','"CONTINUOUS RAIN WARNING"');
do $$ begin assert public.get_local_flood_risk('Subang Jaya')->>'level'='moderate','valid continuous rain category elevates Moderate';end $$;
update public.weather_forecasts set warnings_fetched_at=now()-interval '30 minutes';
do $$ begin assert public.get_local_flood_risk('Subang Jaya')->>'level'='low','stale warning skipped';end $$;

-- Cache write queues one window for selected-town devices; no independent network fetch.
insert into public.location_forecast_cache(area,refresh_token,refresh_after,forecast) values('Subang Jaya',gen_random_uuid(),now(),jsonb_build_object('fetchedAt',extract(epoch from now())*1000,'rainAdvisories',jsonb_build_array(jsonb_build_object('id','TEST-ONLY-period','start',extract(epoch from now()+interval '20 minutes')*1000,'end',extract(epoch from now()+interval '80 minutes')*1000,'probability',85,'active',true))));
do $$ declare eid uuid;n int;begin
 select id into strict eid from public.app_notification_events where kind='rain_forecast';
 assert public.local_weather_event_current(eid);assert (select count(*)=1 from public.app_notification_deliveries where notification_id=eid),'forecast town isolation';
 assert (select body like '%85% chance of rain%' and body not like '%MET%' from public.app_notification_events where id=eid);
 update public.location_forecast_cache set forecast=jsonb_set(forecast,'{rainAdvisories,0,probability}','88');
 assert (select count(*)=1 from public.app_notification_events where kind='rain_forecast'),'same forecast period deduped';
 assert (select details->>'probability'='88' from public.app_notification_events where id=eid);
 update public.location_forecast_cache set forecast=jsonb_set(forecast,'{rainAdvisories,0,active}','false');
 assert not public.local_weather_event_current(eid),'cancelled forecast skipped at send';
 update public.location_forecast_cache set forecast=jsonb_set(forecast,'{fetchedAt}',to_jsonb(extract(epoch from now()-interval '15 minutes')*1000));
 assert not public.local_weather_event_current(eid),'stale forecast skipped';
 update public.location_forecast_cache set forecast=jsonb_build_object('fetchedAt',extract(epoch from now())*1000,'rainAdvisories',jsonb_build_array('{}'::jsonb));
 assert (select count(*)=1 from public.app_notification_events where kind='rain_forecast'),'malformed candidate does not queue';
end $$;

do $$ declare malformed jsonb;begin
 for malformed in select value from jsonb_array_elements('[null,{},[],{"fetchedAt":"NaN","rainAdvisories":[]},{"fetchedAt":1e100,"rainAdvisories":{}},{"fetchedAt":0,"rainAdvisories":null}]'::jsonb) loop
 update public.location_forecast_cache set forecast=malformed where area='Subang Jaya';
 assert not exists(select 1 from public.app_notification_events where kind='rain_forecast' and public.local_weather_event_current(id)),'malformed cache never current';
 end loop;
 update public.location_forecast_cache set forecast=jsonb_build_object('fetchedAt',extract(epoch from now())*1000,'rainAdvisories',jsonb_build_array(jsonb_build_object('id','TEST-malformed','active',true,'probability','NaN','start',1e100,'end',1e100))) where area='Subang Jaya';
 assert (select count(*)=1 from public.app_notification_events where kind='rain_forecast'),'invalid advisory skipped without failing cache save';
end $$;

-- Run a public getter under actual anon role; private state never becomes readable.
set local role anon;
select public.get_local_flood_risk('Subang Jaya');
do $$ begin
 begin perform 1 from public.local_flood_risk_state;raise exception 'private read unexpectedly allowed';exception when insufficient_privilege then null;end;
 begin insert into public.local_risk_coverage(area,station_id) values('Subang Jaya','jps-3015001_');raise exception 'coverage write unexpectedly allowed';exception when insufficient_privilege then null;end;
 begin perform public.refresh_local_flood_risk('Subang Jaya');raise exception 'public command unexpectedly allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
do $$ begin
 begin update public.local_flood_risk_state set result='{}';raise exception 'authenticated write unexpectedly allowed';exception when insufficient_privilege then null;end;
 begin delete from public.local_risk_coverage;raise exception 'authenticated coverage delete unexpectedly allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;

do $$ declare qid bigint;begin
 update public.monitoring_station_observations set value=14,observed_at=now(),thresholds='{"alertM":12,"warningM":13,"dangerM":13.5}' where station_id='jps-27877';
 perform public.refresh_local_flood_risk('Subang Jaya');
 select q.id into qid from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id where e.kind='flood_risk' and e.severity='danger' and public.app_notification_push_is_current(q.id) order by q.id desc limit 1;
 assert qid is not null,'current high result has delivery';
 update public.citizen_weather_push_preferences set area='Subang Jaya',district='Petaling' where device_id='79000000-0000-4000-8000-000000000012';
 assert exists(select 1 from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id where q.device_id='79000000-0000-4000-8000-000000000012' and e.kind='flood_risk' and public.app_notification_push_is_current(q.id)),'second device gets current existing episode';
 update public.citizen_weather_push_preferences set area='Klang',district='Klang' where device_id='79000000-0000-4000-8000-000000000012';

 update public.citizen_push_devices set app_role='volunteer' where id='79000000-0000-4000-8000-000000000011';
 assert not public.app_notification_push_is_current(qid),'role eligibility rechecked';
 update public.citizen_push_devices set app_role='citizen' where id='79000000-0000-4000-8000-000000000011';
 assert public.app_notification_push_is_current(qid),'eligible Citizen device restored';
 update public.citizen_weather_push_preferences set area='Puchong',district='Petaling' where device_id='79000000-0000-4000-8000-000000000011';
 assert not public.app_notification_push_is_current(qid),'town switched after enqueue cannot send';
 assert (select cancelled from public.app_notification_deliveries where id=qid),'old-town pending queue cancelled';
 update public.citizen_weather_push_preferences set area='Subang Jaya' where device_id='79000000-0000-4000-8000-000000000011';
 assert public.app_notification_push_is_current(qid),'returning town safely rearms existing unsent episode';
 update public.monitoring_station_observations set value=0 where station_id like 'jps-rain-SEL-%' and station_id in(select station_id from public.local_risk_coverage);
 update public.monitoring_station_observations set value=11 where station_id='jps-27877';
 perform public.refresh_local_flood_risk('Subang Jaya');
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='low','confirmed recovery updates risk quietly';
 update public.monitoring_station_observations set value=14 where station_id='jps-27877';
 perform public.refresh_local_flood_risk('Subang Jaya');
 update public.local_risk_push_state set last_pushed_at=now()-interval '61 minutes';
 update public.monitoring_station_observations set value=13 where station_id='jps-27877';
 perform public.refresh_local_flood_risk('Subang Jaya');
 assert not exists(select 1 from public.app_notification_events where kind='flood_risk' and details->>'riskEpisode'=(select episode_id::text from public.local_flood_risk_state where area='Subang Jaya') and details->>'pushEligible'='true'),'High to Moderate recovery stays quiet after cooldown';
 update public.monitoring_station_observations set value=11 where station_id='jps-27877';
 perform public.refresh_local_flood_risk('Subang Jaya');

 assert not public.app_notification_push_is_current(qid),'late high queue cannot send after recovery';
 update public.monitoring_station_observations set observed_at=now()-interval '30 minutes' where station_id in(select station_id from public.local_risk_coverage);
 assert public.get_local_flood_risk('Subang Jaya')->>'level'='unavailable','stale all sources cannot produce Low';
end $$;

-- Retained only until the Node harness validates real outbox -> sender payloads.
update public.monitoring_station_observations set value=14,observed_at=now()-interval '1 minute' where station_id='jps-27877';
select public.refresh_local_flood_risk('Subang Jaya');
update public.location_forecast_cache set forecast=jsonb_build_object('fetchedAt',extract(epoch from now())*1000,'rainAdvisories',jsonb_build_array(jsonb_build_object('id','TEST-ONLY-final-period','start',extract(epoch from now()+interval '20 minutes')*1000,'end',extract(epoch from now()+interval '80 minutes')*1000,'probability',90,'active',true))) where area='Subang Jaya';
rollback;

