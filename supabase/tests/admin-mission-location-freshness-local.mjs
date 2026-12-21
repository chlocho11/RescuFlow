import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';

const db = new PGlite();
const migration = await readFile(
  new URL('../migrations/202612210003_mission_location_freshness.sql', import.meta.url),
  'utf8',
);
const reference = '00000000-0000-4000-8000-000000000001';

try {
  await db.exec(`
    create table public.sos_live_locations (
      sos_id uuid not null,
      participant_role text not null,
      latitude double precision not null,
      longitude double precision not null,
      accuracy_meters double precision not null,
      observed_at timestamptz not null,
      primary key (sos_id, participant_role)
    );
    create table public.citizen_sos_requests (
      sos_id uuid primary key,
      citizen_firebase_uid text not null,
      original_report_data jsonb not null,
      sos_status text not null
    );
    create table public.sos_mission_assignments (
      sos_id uuid primary key,
      volunteer_firebase_uid text not null
    );
    create table public.volunteer_applications (
      firebase_uid text primary key,
      application_status text not null
    );
    create table public.sos_reviewers (firebase_uid text primary key);
    create table public.rescue_route_cooldown (
      sos_id uuid not null,
      audience_role text not null,
      requested_at timestamptz not null,
      origin_latitude double precision not null,
      origin_longitude double precision not null,
      destination_latitude double precision,
      destination_longitude double precision,
      constraint rescue_route_cooldown_pkey primary key (sos_id, audience_role)
    );
    create table public.rescue_route_budget (
      utc_day date primary key,
      request_count integer not null
    );
    create function public.can_review_citizen_sos()
      returns boolean language sql stable as $$ select true $$;
    create function public.firebase_owner(uid text)
      returns boolean language sql stable as $$ select uid = 'test-citizen' $$;
  `);
  await db.exec(migration);
  await db.query(
    `insert into public.citizen_sos_requests
      values ($1, 'test-citizen', '{"location":{"point":{"lat":3.1,"lng":101.5}}}', 'assigned')`,
    [reference],
  );
  await db.query(
    `insert into public.sos_mission_assignments values ($1, 'test-volunteer')`,
    [reference],
  );
  await db.exec(`insert into public.volunteer_applications
    values ('test-volunteer', 'approved')`);
  await db.query(
    `insert into public.sos_live_locations values
      ($1, 'citizen', 3.1, 101.5, 10, now() - interval '59 minutes'),
      ($1, 'volunteer', 3.2, 101.6, 12, now() - interval '59 minutes')`,
    [reference],
  );

  assert.equal(
    (await db.query('select * from public.admin_sos_live_locations()')).rows.length,
    2,
  );
  assert.equal(
    (
      await db.query(
        'select * from public.read_rescue_route_positions($1)',
        [reference],
      )
    ).rows.length,
    2,
  );

  await db.exec(
    `update public.sos_live_locations
      set observed_at = now() - interval '61 minutes'`,
  );
  assert.equal(
    (await db.query('select * from public.admin_sos_live_locations()')).rows.length,
    0,
  );
  assert.equal(
    (
      await db.query(
        'select * from public.read_rescue_route_positions($1)',
        [reference],
      )
    ).rows.length,
    0,
  );

  await db.exec(
    `update public.sos_live_locations
      set observed_at = now() - interval '4 minutes'
      where participant_role = 'volunteer'`,
  );
  assert.equal(
    (
      await db.query(
        'select public.reserve_rescue_route($1, $2) as result',
        [reference, 'test-citizen'],
      )
    ).rows[0].result.state,
    'reserved',
  );
  await db.exec(
    `update public.sos_live_locations
      set observed_at = now() - interval '6 minutes'
      where participant_role = 'volunteer'`,
  );
  assert.equal(
    (
      await db.query(
        'select public.reserve_rescue_route($1, $2) as result',
        [reference, 'test-citizen'],
      )
    ).rows[0].result.state,
    'waiting_for_volunteer_gps',
  );

  console.log('PASS mission location visibility and route freshness windows');
} finally {
  await db.close();
}
