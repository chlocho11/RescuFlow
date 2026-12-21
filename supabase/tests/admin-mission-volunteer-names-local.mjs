import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';

const db = new PGlite();
try {
  await db.exec(`create role anon; create role authenticated;
    create function public.can_review_citizen_sos() returns boolean language sql stable as $$ select current_setting('test.reviewer', true) = 'yes' $$;
    create table public.citizen_sos_requests(sos_id uuid primary key, sos_status text);
    create table public.sos_mission_assignments(sos_id uuid, volunteer_firebase_uid text);
    create table public.volunteer_applications(firebase_uid text, profile_data jsonb);
    insert into public.citizen_sos_requests values ('00000000-0000-4000-8000-000000000001','assigned'),('00000000-0000-4000-8000-000000000002','approved');
    insert into public.sos_mission_assignments values ('00000000-0000-4000-8000-000000000001','v1'),('00000000-0000-4000-8000-000000000002','v2');
    insert into public.volunteer_applications values ('v1','{"fullName":"Test Volunteer","phone":"private"}'),('v2','{"fullName":"Not assigned"}');`);
  await db.exec(await readFile(new URL('../migrations/202612210001_admin_mission_volunteer_name.sql', import.meta.url), 'utf8'));
  await db.exec("set role authenticated; select set_config('test.reviewer','yes',false)");
  const result = await db.query("select * from public.admin_mission_volunteer_names(array['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002']::uuid[])");
  assert.deepEqual(result.rows, [{ reference: '00000000-0000-4000-8000-000000000001', volunteer_name: 'Test Volunteer' }]);
  await db.exec("select set_config('test.reviewer','no',false)");
  await assert.rejects(() => db.query("select * from public.admin_mission_volunteer_names('{}'::uuid[])"), { code: '42501' });
  await db.exec("reset test.reviewer");
  await assert.rejects(() => db.query("select * from public.admin_mission_volunteer_names('{}'::uuid[])"), { code: '42501' });
  await db.exec("select set_config('test.reviewer','yes',false)");
  await assert.rejects(() => db.query("select * from public.admin_mission_volunteer_names(array_fill('00000000-0000-4000-8000-000000000001'::uuid, array[101]))"), { code: '22023' });
  console.log('Admin mission volunteer name checks passed.');
} finally { await db.close(); }
