// Combined offline acceptance: actual source preparation, handler, SQL commands,
// public RPCs, outbox claim and sender formatting. All labelled fixtures rollback.
// Firebase verification/lookup are injected offline; no real login or push transport.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { prepareSnapshot } from '../functions/monitoring-admin/prepare.mjs';
import { createHandler } from '../functions/monitoring-admin/handler.mjs';
import { buildAppPush } from '../functions/citizen-push/appPush.ts';

export async function runMonitoringAcceptance(db) {
 const uid='TEST-ONLY-combined-admin';
 const citizen='TEST-ONLY-combined-citizen';
 const near='79000000-0000-4000-8000-000000000001';
 const far='79000000-0000-4000-8000-000000000002';
 const originalFetch=globalThis.fetch;
 globalThis.fetch=()=>{throw Error('Offline acceptance forbids external fetch');};
 await db.exec('begin');
 try {
  const query=async(sql,args=[],role=null)=>{
   if(role)await db.exec(`set local role ${role}`);
   try{return await db.query(sql,args);}finally{if(role)await db.exec('reset role');}
  };
  const rpc=async(name,args=[],role='service_role')=>(await query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) value`,args,role)).rows[0].value;
  await db.query("insert into public.sos_reviewers(uid) values($1)",[uid]);
  await db.query("insert into public.citizen_profiles(uid,profile) values($1,'{}')",[citizen]);
  await db.query("insert into public.citizen_push_devices(id,uid,endpoint,p256dh,auth_key) values($1,$3,'https://fcm.googleapis.com/TEST-ONLY-combined-near',repeat('a',87),repeat('a',22)),($2,$3,'https://fcm.googleapis.com/TEST-ONLY-combined-far',repeat('b',87),repeat('b',22))",[near,far,citizen]);
  await db.query("insert into public.citizen_weather_push_preferences(device_id,area,district) values($1,'Klang','Klang'),($2,'Tanjung Karang','Kuala Selangor')",[near,far]);
  await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({role:'service_role'})]);
  const now=Number((await db.query('select extract(epoch from now())*1000 n')).rows[0].n);
  const at=minutes=>new Date(now-minutes*60000).toISOString();
  const water=JSON.parse(await readFile(new URL('../functions/monitoring-admin/water-catalog.json',import.meta.url),'utf8'));
  const rainfall=JSON.parse(await readFile(new URL('../functions/monitoring-admin/rainfall-catalog.json',import.meta.url),'utf8'));
  const station=water.find(r=>r.historyKey==='DESAKEMUNING');
  assert.ok(station,'Real existing catalogue station required');
  let disabled=false;let verified=0;let lookedUp=0;let published=0;
  const deps={
   verify:async token=>{assert.equal(token,'offline.synthetic');verified++;return {uid,authTime:10};},
   lookup:async supplied=>{assert.equal(supplied,uid);lookedUp++;return {localId:uid,emailVerified:true,disabled,validSince:'1'};},
   isReviewer:async supplied=>(await query('select exists(select 1 from public.sos_reviewers where uid=$1) allowed',[supplied])).rows[0].allowed,
   claim:supplied=>rpc('claim_monitoring_capture',[supplied]),
   previous:async kind=>(await rpc('get_monitoring_snapshot',[kind]))?.payload??null,
   prepare:(kind,input,previous,options)=>prepareSnapshot(kind,input,{water,rainfall,previous,now,...options}),
   stage:a=>rpc('stage_monitoring_snapshot',[a.p_uid,a.p_kind,JSON.stringify(a.p_payload),JSON.stringify(a.p_readings),JSON.stringify(a.p_report),a.p_complete]),
   publish:a=>{published++;return rpc('publish_monitoring_snapshot',[a.p_uid,a.p_draft_id,a.p_command_id]);},
   collect:()=>{throw Error('Synthetic imports do not collect remote data');},
  };
  const handler=createHandler(deps,[]);
  const invoke=body=>handler(new Request('http://localhost/monitoring-admin',{method:'POST',headers:{authorization:'Bearer offline.synthetic'},body:JSON.stringify(body)}));
  const importAndPublish=async(kind,payload)=>{
   // Advance only the isolated cooldown fixture; no wall-clock sleeps or retries.
   await db.query("update public.monitoring_capture_claims set claimed_at=now()-interval '61 seconds' where uid=$1",[uid]);
   const stagedResponse=await invoke({action:'import',kind,payload});
   assert.equal(stagedResponse.status,200,JSON.stringify(await stagedResponse.clone().json()));
   const {draft}=await stagedResponse.json();
   assert.equal(draft.kind,kind);
   const command={action:'publish',draftId:draft.id,commandId:randomUUID()};
   const response=await invoke(command);
   assert.equal(response.status,200,JSON.stringify(await response.clone().json()));
   const {publication}=await response.json();
   assert.equal(publication.kind,kind);assert.equal(publication.alreadyPublished,false);
   const retry=await invoke(command);assert.equal(retry.status,200);assert.equal((await retry.json()).publication.alreadyPublished,true);
   const snapshot=await rpc('get_monitoring_snapshot',[kind],'anon');
   const versions=await rpc('get_monitoring_snapshot_versions',[],'anon');
   assert.equal(snapshot.revision,publication.revision);
   assert.equal(versions.find(v=>v.kind===kind).revision,snapshot.revision);
   assert.equal(snapshot.payload.schemaVersion,1);
   assert.deepEqual(Object.keys(snapshot).sort(),['kind','payload','publishedAt','revision']);
   assert.deepEqual(Object.keys(versions.find(v=>v.kind===kind)).sort(),['kind','publishedAt','revision']);
   return {draft,command,publication,snapshot};
  };
  const checkJobs=async(kind,severity,band=null)=>{
   const jobs=(await query('select * from public.claim_app_notification_push_batch()',[],'service_role')).rows;
   const job=jobs.find(j=>j.kind===kind&&j.severity===severity&&(band===null||j.details.band===band));
   assert.ok(job,`Expected ${kind} ${severity} ${band??''} outbox claim`);
   assert.equal(job.device_id,near);assert.equal(job.area,'Klang');
   assert.ok(!jobs.some(j=>j.device_id===far),'Distant selected-town installation excluded');
   assert.ok(job.details.distanceKm>=0&&job.details.distanceKm<=30);
   const wire=JSON.parse(JSON.stringify(job)); // PostgREST serialises PostgreSQL timestamptz values to JSON strings.
   const formatted=buildAppPush(wire,now);assert.ok(formatted,`Sender accepts ${kind} ${band??severity}`);
   assert.equal(formatted.payload.severity,severity);assert.equal(formatted.payload.path,'/alerts');
   assert.match(formatted.payload.body,/\d+(?:\.\d+)? km from Klang/);
   assert.ok(!JSON.stringify(formatted.payload).includes('TEST-ONLY-combined-admin'));
   for(const j of jobs)await db.query('update public.app_notification_deliveries set delivered_at=now() where id=$1',[j.id]);
   assert.equal((await query('select * from public.claim_app_notification_push_batch()',[],'service_role')).rows.length,0,'No repeat claim after delivered');
   return job;
  };
  const waterPayload=(value,time)=>({schemaVersion:1,retrievedAt:at(0),stations:[{gaugeId:station.gaugeId,historyKey:station.historyKey,retrievedAt:at(0),sourceStatus:'read',observedAt:time,levelM:value,thresholds:{alertM:1,warningM:2,dangerM:3},privateSos:'MUST NOT SURVIVE'}]});
  const first=await importAndPublish('water',waterPayload(2,at(10)));
  assert.equal(first.snapshot.payload.stations.find(r=>r.historyKey===station.historyKey).levelM,2);
  assert.ok(!JSON.stringify(first.snapshot).includes('MUST NOT SURVIVE'));
  await checkJobs('monitoring_water','warning');
  await importAndPublish('water',waterPayload(3,at(9)));await checkJobs('monitoring_water','danger');
  console.log('PASS combined water prepare/import/publish/public revision/outbox/sender Warning and Danger with selected-town km');
  const regionUrl='https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1';
  const pps=(occupancy,time)=>({schemaVersion:1,retrievedAt:at(0),regions:[{state:'SEL',sourceUrl:regionUrl,sourceUpdatedAt:time},{state:'WLH',sourceUrl:'https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=14&b=1',sourceUpdatedAt:null}],shelters:[{id:'79000001',name:'TEST ONLY '+ 'P'.repeat(170),state:'SEL',district:'Klang',mukim:'Klang',lat:3.04,lng:101.45,people:occupancy,families:10,occupancyPercent:occupancy,openedLabel:null,sourceUpdatedAt:time,sourceUrl:regionUrl,disaster:'Banjir',active:true,privateContact:'MUST NOT SURVIVE'}]});
  await importAndPublish('pps',pps(80,at(8)));await checkJobs('pps','warning',80);
  await importAndPublish('pps',pps(100,at(7)));await checkJobs('pps','danger',100);
  console.log('PASS combined PPS prepare/import/publish/public revision/outbox/sender capacity80 Warning and100 Danger');
  // The actual handler must recheck current lookup before its trusted write.
  const before=published;disabled=true;
  assert.equal((await invoke(first.command)).status,401);assert.equal(published,before);
  disabled=false;await db.query('delete from public.sos_reviewers where uid=$1',[uid]);
  assert.equal((await invoke(first.command)).status,403);assert.equal(published,before);
  assert.equal(verified,lookedUp);assert.ok(verified>=14);
  console.log('PASS combined handler rechecks disabled identity and current reviewer before publication');
 } finally {
  await db.exec('reset role; rollback');globalThis.fetch=originalFetch;
 }
 assert.equal((await db.query("select count(*)::int n from public.citizen_profiles where uid like 'TEST-ONLY-combined-%'")).rows[0].n,0);
 assert.equal((await db.query("select count(*)::int n from public.monitoring_publish_audit where actor_uid='TEST-ONLY-combined-admin'")).rows[0].n,0);
 console.log('PASS combined acceptance fixtures/audit rolled back; no hosted/provider/push transport calls');
}
