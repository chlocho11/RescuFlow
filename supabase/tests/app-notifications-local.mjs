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
console.log('PASS base migration applied to isolated PostgreSQL');
await db.exec(await readFile(new URL('./app_notifications.sql',import.meta.url),'utf8'));
console.log('PASS base rollback assertions');
const remaining = await db.query("select count(*)::int as count from public.citizen_profiles where uid like 'TESTONLY-notification-%'");
if (remaining.rows[0].count !== 0) throw new Error('Rollback left synthetic fixtures');
console.log('PASS no synthetic fixtures retained');
if (process.argv.includes('--monitoring')) {
  await db.exec(await file('202612070002_monitoring_notifications.sql'));
  console.log('PASS monitoring migration applied');
  await db.exec(await readFile(new URL('./monitoring_notifications.sql',import.meta.url),'utf8'));
  console.log('PASS monitoring rollback assertions');
}
} catch(error) {
  console.error('FAIL',error.message,error.code ?? '',error.where ?? '');
  process.exitCode=1;
} finally { await db.close(); }
