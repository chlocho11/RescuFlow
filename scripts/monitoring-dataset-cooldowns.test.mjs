import {PGlite} from '../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create table public.sos_reviewers(firebase_uid text primary key);insert into public.sos_reviewers values('reviewer');`);
 await db.exec(await readFile(new URL('../supabase/migrations/202612190001_monitoring_dataset_cooldowns.sql',import.meta.url),'utf8'));
 for(const kind of ['water','rainfall','pps'])assert.equal((await db.query('select public.claim_monitoring_capture($1,$2) as ok',['reviewer',kind])).rows[0].ok,true);
 await assert.rejects(db.query("select public.claim_monitoring_capture('reviewer','water')"),e=>e.code==='PT429');
 await assert.rejects(db.query("select public.claim_monitoring_capture('other','pps')"),e=>e.code==='42501');
 await assert.rejects(db.query("select public.claim_monitoring_capture('reviewer','invalid')"),e=>e.code==='22023');
 await db.exec("update public.monitoring_dataset_capture_claims set claimed_at=clock_timestamp()-interval '61 seconds' where kind='water'");
 assert.equal((await db.query("select public.claim_monitoring_capture('reviewer','water') as ok")).rows[0].ok,true);
 const privileges=await db.query("select has_table_privilege('authenticated','public.monitoring_dataset_capture_claims','select') as read,has_function_privilege('authenticated','public.claim_monitoring_capture(text,text)','execute') as call");
 assert.deepEqual(privileges.rows[0],{read:false,call:false});
 console.log('PASS independent dataset limits, same-kind denial, expiry, reviewer and private permissions');
}finally{await db.close();}
