import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';
const db=new PGlite();
try {
 await db.exec(`create schema auth;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(current_setting('request.jwt.claims',true),'{}')::jsonb$$;
 create function public.firebase_owner(actor text) returns boolean language sql stable as $$select actor is not null and coalesce((auth.jwt()->>'email_verified')::boolean,false)$$;
 create table volunteer_applications(firebase_uid text primary key,application_status text);
 create table citizen_sos_requests(sos_id uuid primary key,received_at timestamptz,sos_status text,original_report_data jsonb);
 create table sos_mission_assignments(sos_id uuid primary key,volunteer_firebase_uid text);
 create table sos_review_decisions(sos_id uuid primary key,confirmed_priority text);
 insert into volunteer_applications values('TEST-volunteer','approved'),('TEST-pending','pending');
 insert into citizen_sos_requests values
 ('20000000-0000-4000-8000-000000000001',now(),'approved','{"emergency":"Trapped by floodwater","people":4,"waterLevel":"Knee to waist","reportedUrgency":"Medium","extraHelp":["Child"],"description":"TEST ONLY four people trapped","location":{"address":"TEST ONLY rescue point","point":{"lat":3.05123,"lng":101.45123}}}'),
 ('20000000-0000-4000-8000-000000000002',now(),'assigned','{"emergency":"Evacuation help","people":2,"description":"Private other assignment","location":{"address":"Private other address","point":{"lat":3.05123,"lng":101.45123}}}');
 insert into sos_review_decisions values('20000000-0000-4000-8000-000000000001','high');
 insert into sos_mission_assignments values('20000000-0000-4000-8000-000000000002','TEST-other');`);
 await db.exec(await readFile(new URL('../migrations/202612200001_volunteer_case_priority_details.sql',import.meta.url),'utf8'));
 const identify=async(sub,verified=true)=>db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub,email_verified:verified})]);
 const missions=async(ref=null)=>(await db.query('select volunteer_sos_missions($1::uuid) as result',[ref])).rows[0].result;
 await identify('TEST-pending');
 await assert.rejects(missions(),e=>e.code==='42501');
 await identify('TEST-volunteer',false);
 await assert.rejects(missions(),e=>e.code==='42501');
 await identify('TEST-volunteer');
 const list=await missions();
 assert.equal(list.length,1);assert.equal(list[0].priority,'high');assert.equal(list[0].location,undefined);
 const [detail]=await missions('20000000-0000-4000-8000-000000000001');
 assert.deepEqual(detail.location,{address:'TEST ONLY rescue point',point:{lat:3.05123,lng:101.45123}});
 assert.equal(detail.waterLevel,'Knee to waist');assert.deepEqual(detail.extraHelp,['Child']);assert.equal(detail.description,'TEST ONLY four people trapped');
 assert.deepEqual(await missions('20000000-0000-4000-8000-000000000002'),[]);
 const map=(await db.query('select volunteer_case_map() as result')).rows[0].result;
 const available=map.records.find(x=>x.status==='approved');
 assert.equal(available.priority,'high');assert.deepEqual(available.position,{lat:3.05,lng:101.45});
 assert.equal(available.description,undefined);assert.equal(available.location,undefined);
 const other=map.records.find(x=>x.status==='assigned');assert.equal(other.priority,'unassessed');assert.equal(other.approximate,true);
 await identify('TEST-pending');await assert.rejects(db.query('select volunteer_case_map()'),e=>e.code==='42501');
 console.log('PASS selected SOS facts/location, confirmed priority, approximate map privacy, other-assignment isolation and eligibility');
} finally {await db.close();}
