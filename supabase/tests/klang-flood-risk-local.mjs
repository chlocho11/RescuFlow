// Disposable PostgreSQL (PGlite) verification; never connects to hosted data.
// npm install --prefix .notification-test-runtime --no-save --package-lock=false @electric-sql/pglite
import { PGlite } from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';
import { readFile } from 'node:fs/promises';
const db = new PGlite();
const file = name => readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8');
try {
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
grant usage on schema auth to anon,authenticated,service_role;
grant execute on function auth.jwt() to anon,authenticated,service_role;`);
// The actual registration tables/functions/RLS, before unrelated Storage setup.
await db.exec((await file('202611040001_registration.sql')).split('insert into storage.buckets')[0]);
for (const name of ['202611100001_citizen_sos.sql','202611100002_citizen_sos_photos.sql','202611100003_citizen_sos_review.sql','202611100004_citizen_sos_missions.sql']) {
  await db.exec(await file(name));
}
// Current mission status extension; rest of the progress RPC is outside this test.
await db.exec(`alter table public.citizen_sos_requests drop constraint citizen_sos_requests_status_check,
add constraint citizen_sos_requests_status_check check(status in ('under_review','approved','rejected','assigned','en_route','assistance_in_progress','completed'));
create table public.volunteer_reviewers(uid text primary key);`);
await db.exec(await file('202611100010_citizen_sos_push.sql'));
await db.exec(await file('202611090001_weather_forecasts.sql'));
await db.exec(await file('202611090002_weather_warnings.sql'));
await db.exec(await file('202611100009_selangor_weather_warnings.sql'));
await db.exec(await file('202611210001_weather_push.sql'));
await db.exec(await file('202611220001_sos_communication.sql'));
await db.exec(await file('202612070001_app_notifications.sql'));

await db.exec(await file('202612070002_monitoring_notifications.sql'));
if (!process.argv.includes('--red')) await db.exec(await file('202612070003_monitoring_publish.sql'));

await db.exec(await file('202612090001_monitoring_alert_grouping.sql'));
await db.exec(await file('202611090003_location_forecast_cache.sql'));
await db.exec(await file('202612160002_local_flood_risk.sql'));

// Current deployed catalogue column contract; risk rules are unchanged historical
// routines in this fixture, so restore their column spelling after coverage DML.
await db.exec('alter table public.monitoring_station_catalogue rename column kind to observation_type');
await db.exec(await file('202612190004_klang_flood_risk_coverage.sql'));
await db.exec('alter table public.monitoring_station_catalogue rename column observation_type to kind');
await db.exec(`begin;
insert into public.citizen_profiles(uid,profile) values('TEST-ONLY-klang-risk','{}');
insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values
('79000000-0000-4000-8000-000000000031','TEST-ONLY-klang-risk','https://fcm.googleapis.com/TEST-klang',repeat('a',87),repeat('a',22)),
('79000000-0000-4000-8000-000000000032','TEST-ONLY-klang-risk','https://fcm.googleapis.com/TEST-subang',repeat('b',87),repeat('b',22));
insert into public.citizen_weather_push_preferences(device_id,area,district) values
('79000000-0000-4000-8000-000000000031','Klang','Klang'),('79000000-0000-4000-8000-000000000032','Subang Jaya','Petaling');
create function pg_temp.klang_row(id text,v numeric,age int default 20) returns jsonb language sql as $$
select jsonb_build_object('stationId',station_id,'stationName',station_name,'kind',kind,'lat',latitude,'lng',longitude,'value',v,'observedAt',now()-age*interval '1 minute') ||
case when kind='water' then jsonb_build_object('thresholds',jsonb_build_object('alertM',12,'warningM',13,'dangerM',13.5)) else '{}'::jsonb end
from public.monitoring_station_catalogue where station_id=id $$;
`);
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const result=async()=> (await db.query("select public.get_local_flood_risk('Klang') as r")).rows[0].r;
let sequence=0;
const ingest=async(id,value,age)=>{sequence++;return db.query("select public.ingest_monitoring_snapshot($4,jsonb_build_array(pg_temp.klang_row($1,$2,$3)))",[id,value,age??20-sequence,'TEST-ONLY-klang-'+sequence]);};
assert((await result()).level==='unavailable','Missing is unavailable');
await db.exec("select public.ingest_monitoring_snapshot('TEST-ONLY-klang-normal',(select jsonb_agg(pg_temp.klang_row(c.station_id,case when c.kind='water' then 11 else 0 end)) from public.local_risk_coverage m join public.monitoring_station_catalogue c using(station_id) where m.area='Klang'))");
assert((await result()).level==='low','Complete normal is Low');
await db.query("select public.ingest_monitoring_snapshot('TEST-ONLY-klang-datum',jsonb_build_array(pg_temp.klang_row('jps-PEKANMERU',100,19)||jsonb_build_object('thresholds',jsonb_build_object('alertM',110,'warningM',120,'dangerM',130))))");
assert((await result()).level==='low','Each station uses its own thresholds, not absolute water height');

await ingest('jps-27877',14);assert((await result()).level==='low','Subang Danger does not affect Klang');
await ingest('jps-3014080_',13);let r=await result();assert(r.level==='moderate'&&r.reasonCode==='river_warning','Own river Warning');
const expected=(await db.query("select public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude) as km from public.monitoring_towns t,public.monitoring_station_catalogue c where t.area='Klang' and c.station_id='jps-3014080_'")).rows[0].km;
assert(Math.abs(r.distanceKm-expected)<0.00001,'Distance is measured from Klang to trigger');
const count=async()=>Number((await db.query("select count(*) n from public.app_notification_events where kind='flood_risk' and area='Klang'")).rows[0].n);
const prior=await count();await ingest('jps-3014080_',13);assert(await count()===prior,'Repeat publication quiet');
await ingest('jps-3014080_',11);await ingest('jps-rain-SEL-27928',11);assert((await result()).level==='moderate','11mm rain Warning');
await ingest('jps-rain-SEL-27928',31);await ingest('jps-3014080_',13);assert((await result()).level==='high','Heavy rain plus river Warning is High');
await ingest('jps-rain-SEL-27928',0);await ingest('jps-3014080_',13.5);r=await result();assert(r.level==='high'&&r.reasonCode==='river_danger','Station Danger is High');
const {parseLocalFloodRisk}=await import('../../user-web/src/features/flood-risk/floodRiskData.ts');
assert(parseLocalFloodRisk(r,'Klang').level==='high','Actual result reaches Home parser');
const {buildAppPush}=await import('../functions/citizen-push/appPush.ts');
const jobs=(await db.query('select * from public.claim_app_notification_push_batch()')).rows.filter(j=>j.kind==='flood_risk'&&j.area==='Klang');
assert(jobs.length>0,'Klang outbox reaches sender');
for(const job of jobs){assert(job.device_id==='79000000-0000-4000-8000-000000000031','No wrong-town device');const push=buildAppPush(JSON.parse(JSON.stringify(job)));assert(push&&push.payload.body.includes('Klang')&&push.payload.body.includes((Math.round(job.details.distanceKm*10)/10)+' km from town centre'),'Actual distance reaches push body');}
await db.query("update public.monitoring_station_observations set observed_at=now()-interval '31 minutes' where station_id in(select station_id from public.local_risk_coverage where area='Klang')");
assert((await result()).level==='unavailable','Stale is unavailable');
await db.exec(`insert into public.weather_forecasts(district_id,forecast,fetched_at,selangor_warnings,warnings_fetched_at) values('Ds057','[]',now(),jsonb_build_array(jsonb_build_object('title','THUNDERSTORMS WARNING','districts',jsonb_build_array('Petaling'),'issuedAt',now(),'validFrom',now()-interval '1 hour','validTo',now()+interval '1 hour')),now());`);
assert((await result()).level==='unavailable','Wrong-district warning ignored');
await db.exec("update public.weather_forecasts set selangor_warnings=jsonb_set(selangor_warnings,'{0,districts}','[\"Klang\"]')");
assert((await result()).level==='moderate'&&(await result()).distanceKm===null,'Applicable weather warning without invented distance');
await db.exec("update public.weather_forecasts set selangor_warnings=jsonb_set(selangor_warnings,'{0,title}','\"FLOOD WARNING\"')");
assert((await result()).level==='high','Applicable official flood warning');
await db.exec("update public.weather_forecasts set warnings_fetched_at=now()-interval '31 minutes'");
assert((await result()).level==='unavailable','Stale official warning ignored');

assert((await db.query("select public.get_local_flood_risk('Shah Alam') r")).rows[0].r.level==='unavailable','Other towns stay unsupported');
await db.exec('rollback');
console.log('PASS Klang: missing/normal/rain/river/combined/stale, Subang isolation, exact distance, dedup, actual Home parser and sender');
} catch(e) {console.error('FAIL',e.message,e.code??'');process.exitCode=1;} finally {await db.close();}
