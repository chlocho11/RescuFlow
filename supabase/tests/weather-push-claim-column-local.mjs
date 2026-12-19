// Disposable PostgreSQL only; no real subscription or external send.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';
const db=new PGlite();
try {
 await db.exec(`create role anon;create role authenticated;create role service_role;
 create table public.weather_forecasts(district_id text primary key,warnings_fetched_at timestamptz,selangor_warning_data jsonb);
 create table public.citizen_weather_push_preferences(push_device_id uuid primary key,area_name text,district_name text);
 create table public.citizen_weather_push_deliveries(weather_delivery_id bigint generated always as identity primary key,push_device_id uuid,warning_key text,area_name text,warning_title text,warning_valid_until timestamptz,delivered_at timestamptz,is_cancelled boolean not null default false,next_attempt_at timestamptz not null default now(),delivery_attempt_count int not null default 0,constraint citizen_weather_delivery_once unique(push_device_id,warning_key));
 create function public.citizen_weather_warning_key(jsonb) returns text language sql immutable as $$select md5($1::text)$$;`);
 const src=(await readFile(new URL('../migrations/202612180001_descriptive_column_names.sql',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
 const start=src.indexOf('CREATE OR REPLACE FUNCTION public.claim_citizen_weather_push_batch()');
 const definition=src.slice(start,src.indexOf('$definition$',start));
 await db.exec(definition);
 const metadata=async()=>(await db.query("select proowner,proacl::text,prosecdef,proconfig from pg_proc where oid='public.claim_citizen_weather_push_batch()'::regprocedure")).rows[0];
 const before=await metadata();
 await db.exec(`insert into public.weather_forecasts values('Ds057',now(),'[]');`);
 await assert.rejects(db.query('select * from public.claim_citizen_weather_push_batch()'),e=>e.code==='42703'&&/due.id/.test(e.message));
 console.log('PASS reproduced sender-blocking due.id SQLSTATE42703');
 await db.exec(await readFile(new URL('../migrations/202612190003_weather_push_claim_column.sql',import.meta.url),'utf8'));
 assert.deepEqual(await metadata(),before);
 const warning={title:'Thunderstorms Warning',districts:['Klang'],issuedAt:new Date(Date.now()-60000).toISOString(),validFrom:new Date(Date.now()-60000).toISOString(),validTo:new Date(Date.now()+3600000).toISOString()};
 await db.query("update public.weather_forecasts set selangor_warning_data=$1,warnings_fetched_at=now() where district_id='Ds057'",[[warning]]);
 await db.exec("insert into public.citizen_weather_push_preferences values('19000000-0000-4000-8000-000000000003','Klang','Klang')");
 const jobs=(await db.query('select * from public.claim_citizen_weather_push_batch()')).rows;
 assert.equal(jobs.length,1);assert.equal(jobs[0].area,'Klang');assert.equal(jobs[0].title,'Thunderstorms Warning');assert.ok(jobs[0].id);assert.ok(jobs[0].device_id);
 assert.equal((await db.query('select * from public.claim_citizen_weather_push_batch()')).rows.length,0);
 const pending=(await db.query('select delivery_attempt_count from public.citizen_weather_push_deliveries')).rows;
 assert.equal(pending.length,1);assert.equal(pending[0].delivery_attempt_count,1);
 console.log('PASS fixed claim returns unchanged public contract, once-only claim/cooldown and security metadata');
} catch(e) {console.error('FAIL',e.message,e.code);process.exitCode=1;} finally {await db.close();}
