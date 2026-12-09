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
for (const name of ['app_notifications.sql','monitoring_notifications.sql','monitoring_publish.sql','monitoring_publish_pps.sql']) { await db.exec(await readFile(new URL('./'+name,import.meta.url),'utf8')); console.log('PASS '+name); }
const { runMonitoringAcceptance } = await import('./monitoring-publish-acceptance.mjs');
await runMonitoringAcceptance(db);
// Use actual source preparation, including unavailable catalogue rows.
const { prepareSnapshot } = await import('../functions/monitoring-admin/prepare.mjs');
const water=JSON.parse(await readFile(new URL('../../user-web/src/components/maps/selangorJpsStations.json',import.meta.url),'utf8'));
const rainfall=JSON.parse(await readFile(new URL('../../user-web/src/components/maps/jpsRainfallStations.json',import.meta.url),'utf8'));
await db.exec("insert into public.sos_reviewers(uid) values('TEST-ONLY-prepare-integration')");
for(const kind of ['water','rainfall']) {
 const input=JSON.parse(await readFile(new URL('../../user-web/public/data/'+(kind==='water'?'jps-water-levels':'jps-rainfall')+'.json',import.meta.url),'utf8'));
 input.stations=input.stations.slice(0,1);
 const prepared=prepareSnapshot(kind,input,{water,rainfall,now:Date.now()});
 const staged=await db.query('select public.stage_monitoring_snapshot($1,$2,$3::jsonb,$4::jsonb,$5::jsonb,false) draft',['TEST-ONLY-prepare-integration',kind,JSON.stringify(prepared.payload),JSON.stringify(prepared.readings),JSON.stringify(prepared.report)]);
 if(staged.rows[0].draft.payload.stations.length!==(kind==='water'?water:rainfall).length)throw Error('Prepared catalogue mismatch');
 console.log('PASS actual '+kind+' partial source preparation to database stage');
}
const ppsInput=JSON.parse(await readFile(new URL('../../user-web/public/data/jkm-shelters.json',import.meta.url),'utf8'));
const pps=prepareSnapshot('pps',ppsInput,{water,rainfall,now:Date.now()});
await db.query('select public.stage_monitoring_snapshot($1,$2,$3::jsonb,$4::jsonb,$5::jsonb,false)',['TEST-ONLY-prepare-integration','pps',JSON.stringify(pps.payload),JSON.stringify(pps.readings),JSON.stringify(pps.report)]);
console.log('PASS actual PPS source preparation to database stage');
await db.exec("delete from public.monitoring_snapshot_drafts where owner_uid='TEST-ONLY-prepare-integration';delete from public.sos_reviewers where uid='TEST-ONLY-prepare-integration'");
const count=await db.query('select count(*)::int n from public.monitoring_snapshot_drafts');
if(count.rows[0].n!==0)throw Error('Synthetic fixtures retained');
console.log('PASS no synthetic fixtures retained; no hosted queries');
if(!process.argv.includes('--red')) { await db.exec(await file('202612090001_monitoring_alert_grouping.sql')); await db.exec(await readFile(new URL('./monitoring_alert_grouping.sql',import.meta.url),'utf8')); console.log('PASS grouped monitoring policy'); }

} catch(e) { console.error('FAIL',e.message,e.code ?? '',e.where ?? ''); process.exitCode=1; } finally { await db.close(); }
