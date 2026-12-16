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
await db.exec((await readFile(new URL('./local_flood_risk.sql',import.meta.url),'utf8')).replace(/rollback;\s*$/, ''));
const {buildAppPush}=await import('../functions/citizen-push/appPush.ts');
const jobs=(await db.query('select * from public.claim_app_notification_push_batch()')).rows;
for(const kind of ['flood_risk','rain_forecast']) {
 const row=jobs.find(job=>job.kind===kind);
 const actual=row?JSON.parse(JSON.stringify(row)):undefined;
 if(!actual||!buildAppPush(actual))throw Error('Actual SQL '+kind+' outbox did not produce valid sender payload');
 const expected=await db.query('select public.app_notification_push_payload_is_current($1,$2::jsonb,$3::timestamptz) ok',[actual.id,JSON.stringify(actual.details),actual.expires_at]);
 if(!expected.rows[0].ok)throw Error('Exact claimed payload rejected');
 await db.query("update public.app_notification_events set details=details||'{\"TEST-ONLY-revision\":true}'::jsonb where id=$1",[actual.notification_id]);
 const changed=await db.query('select public.app_notification_push_payload_is_current($1,$2::jsonb,$3::timestamptz) ok',[actual.id,JSON.stringify(actual.details),actual.expires_at]);
 if(changed.rows[0].ok)throw Error('Changed payload accepted after claim');
 await db.query('update public.app_notification_events set details=$2::jsonb where id=$1',[actual.notification_id,JSON.stringify(actual.details)]);
 console.log('PASS actual SQL '+kind+' outbox -> production sender validation');
}
// Real Admin import/preview/publication command path with offline Firebase identity.
const {createHandler}=await import('../functions/monitoring-admin/handler.mjs');
const {prepareSnapshot}=await import('../functions/monitoring-admin/prepare.mjs');
const {parseLocalFloodRisk}=await import('../../user-web/src/features/flood-risk/floodRiskData.ts');
const water=JSON.parse(await readFile(new URL('../functions/monitoring-admin/water-catalog.json',import.meta.url),'utf8'));
const rainfall=JSON.parse(await readFile(new URL('../functions/monitoring-admin/rainfall-catalog.json',import.meta.url),'utf8'));
const now=Number((await db.query('select extract(epoch from now())*1000 n')).rows[0].n);
await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({role:'service_role'})]);
const uid='TEST-ONLY-risk-publication-admin';await db.query('insert into public.sos_reviewers(uid) values($1)',[uid]);
const rpc=async(name,args)=>{await db.exec('set local role service_role');try{return (await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0].result;}catch(error){console.error('TEST ONLY RPC failure',name,error.message);throw error;}finally{await db.exec('reset role');}};
const handler=createHandler({verify:async()=>({uid,authTime:10}),lookup:async()=>({localId:uid,emailVerified:true,disabled:false,validSince:'1'}),isReviewer:async()=>true,
 claim:actor=>rpc('claim_monitoring_capture',[actor]),previous:async kind=>(await rpc('get_monitoring_snapshot',[kind]))?.payload??null,
 prepare:(kind,payload,previous,options)=>prepareSnapshot(kind,payload,{water,rainfall,previous,now,...options}),
 stage:a=>rpc('stage_monitoring_snapshot',[a.p_uid,a.p_kind,JSON.stringify(a.p_payload),JSON.stringify(a.p_readings),JSON.stringify(a.p_report),a.p_complete]),
 publish:a=>rpc('publish_monitoring_snapshot',[a.p_uid,a.p_draft_id,a.p_command_id]),collect:()=>{throw Error('External collection forbidden');}},[]);
const invoke=body=>handler(new Request('http://localhost/monitoring-admin',{method:'POST',headers:{authorization:'Bearer TEST-ONLY-offline'},body:JSON.stringify(body)}));
const payload={schemaVersion:1,retrievedAt:new Date(now).toISOString(),stations:[{gaugeId:null,historyKey:'27877',sourceStatus:'read',retrievedAt:new Date(now).toISOString(),observedAt:new Date(now).toISOString(),levelM:14.1,thresholds:{alertM:12,warningM:13,dangerM:13.5}}]};
const preview=await invoke({action:'import',kind:'water',payload});if(preview.status!==200)throw Error('Admin import failed '+await preview.text());
const {draft}=await preview.json();
const commandId='78000000-0000-4000-8000-000000000099';
const publication=await invoke({action:'publish',draftId:draft.id,commandId});if(publication.status!==200)throw Error('Admin publication failed '+await publication.text());
const result=(await db.query("select public.get_local_flood_risk('Subang Jaya') result")).rows[0].result;
const parsed=parseLocalFloodRisk(result,'Subang Jaya',now);if(parsed.level!=='high'||parsed.water?.stationId!=='jps-27877'||parsed.water.value!==14.1)throw Error('Published risk did not reach Home parser');
const count=(await db.query("select count(*)::int n from public.app_notification_events where kind='flood_risk'")).rows[0].n;
const repeated=await invoke({action:'publish',draftId:draft.id,commandId});if(repeated.status!==200)throw Error('Idempotent publication rejected');
if((await db.query("select count(*)::int n from public.app_notification_events where kind='flood_risk'")).rows[0].n!==count)throw Error('Repeated Admin publish duplicated risk event');
console.log('PASS controlled Admin import/preview/publish -> canonical risk -> real Home parser; repeat command quiet');
await db.exec('rollback');
const retained=await db.query("select count(*)::int n from public.citizen_profiles where uid like 'TEST-ONLY-risk-%'");
if(retained.rows[0].n)throw Error('Test records retained');
console.log('PASS local flood risk/forecast SQL integration; disposable DB, no hosted or transport calls');
} catch(e) { console.error('FAIL',e.message,e.code ?? '',e.where ?? ''); process.exitCode=1; } finally { await db.close(); }
