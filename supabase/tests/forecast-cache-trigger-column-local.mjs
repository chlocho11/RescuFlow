// Disposable PostgreSQL only; no provider, hosted database or notification transport.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';
const db=new PGlite();
try {
 await db.exec(`create role anon;create role authenticated;create role service_role;
 create table public.location_forecast_cache(area_name text primary key,forecast_data jsonb,refresh_after timestamptz not null);
 create table public.local_risk_coverage(area text);
 insert into public.local_risk_coverage values('Klang'),('Klang'),('Subang Jaya');
 create table public.weather_forecasts(id int primary key,selangor_warning_data jsonb,warning_fetched_at timestamptz);
 create table public.test_calls(operation text,area text);
 create function public.queue_rain_forecast_events(text) returns void language sql as $$insert into public.test_calls values('forecast',$1)$$;
 create function public.refresh_local_flood_risk(text) returns void language sql as $$insert into public.test_calls values('warning',$1)$$;`);
 const historic=(await readFile(new URL('../migrations/202612160002_local_flood_risk.sql',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
 const original=historic.slice(historic.indexOf('create function public.refresh_local_weather_cache()'),historic.indexOf('create trigger local_risk_warning_refresh'));
 await db.exec(original);
 await db.exec(`create trigger local_rain_forecast_refresh after insert or update of forecast_data on public.location_forecast_cache for each row execute function public.refresh_local_weather_cache();
 create trigger local_risk_warning_refresh after insert or update of selangor_warning_data on public.weather_forecasts for each row execute function public.refresh_local_weather_cache();`);
 const payload={area:'Klang',fetchedAt:Date.now(),current:{time:'2026-12-19T17:00',weather_code:1,is_day:1,rain:0,showers:0},hours:[],days:[],rainAdvisories:[]};
 const save=()=>db.query(`insert into public.location_forecast_cache(area_name,forecast_data,refresh_after) values('Klang',$1,now()) on conflict(area_name) do update set forecast_data=excluded.forecast_data`,[payload]);
 await assert.rejects(save(),e=>e.code==='42703'&&/area/.test(e.message));
 console.log('PASS reproduced actual renamed-schema forecast save failure: NEW.area missing');
 const metadata=async()=>(await db.query(`select proowner,prosecdef,proconfig,proacl::text from pg_proc where oid='public.refresh_local_weather_cache()'::regprocedure`)).rows[0];
 const before=await metadata();
 await db.exec(await readFile(new URL('../migrations/202612190002_forecast_cache_trigger_column.sql',import.meta.url),'utf8'));
 assert.deepEqual(await metadata(),before);
 await save();
 const saved=(await db.query(`select forecast_data from public.location_forecast_cache where area_name='Klang'`)).rows[0].forecast_data;
 assert.deepEqual(saved,payload);
 await save();
 assert.equal((await db.query(`select count(*)::int n from public.location_forecast_cache where area_name='Klang'`)).rows[0].n,1);
 const calls=(await db.query("select operation,area from public.test_calls")).rows;
 assert.deepEqual(calls,[{operation:'forecast',area:'Klang'},{operation:'forecast',area:'Klang'}]);
 await db.exec("insert into public.weather_forecasts values(1,'[]',now())");
 const warning=(await db.query("select distinct area from public.test_calls where operation='warning' order by area")).rows;
 assert.deepEqual(warning,[{area:'Klang'},{area:'Subang Jaya'}]);
 console.log('PASS fresh forecast/current conditions persist; correct downstream town, repeat save, warning branch and ACL/owner/security unchanged');
} catch(error) { console.error("FAIL",error.message,error.code,error.where); process.exitCode=1; } finally { await db.close(); }
