// Run against disposable PostgreSQL using the same PGlite runtime as app-notifications-local.mjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';

const db = new PGlite();
const migration = name => readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8');
const reference = '00000000-0000-4000-8000-000000000001';
const citizenSession = '00000000-0000-4000-8000-000000000002';
const volunteerSession = '00000000-0000-4000-8000-000000000003';
const secondSession = '00000000-0000-4000-8000-000000000004';

async function signIn(uid, verified = true) {
  await db.exec('reset role; set role authenticated');
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({
    sub: uid, aud: 'rescuflow', iss: 'https://securetoken.google.com/rescuflow', email_verified: verified,
  })]);
}

async function publish(participant, session, action, latitude = 3.12, longitude = 101.55, age = '0 seconds') {
  const { rows } = await db.query(`select public.share_sos_live_location(
    $1, $2, $3, $4, $5, $6, 12, clock_timestamp() - $7::interval) as accepted`,
  [reference, participant, session, action, latitude, longitude, age]);
  return rows[0].accepted;
}

const reviewerFeed = () => db.query('select * from public.admin_sos_live_locations()');
const denied = { code: '42501' };
try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    grant usage on schema auth to authenticated;
    create schema realtime;
    create table realtime.messages (extension text);
    create function realtime.topic() returns text language sql as $$ select 'admin:live-ops'::text $$;
    create table realtime.sent(payload jsonb, event text, topic text, private boolean);
    create function realtime.send(jsonb, text, text, boolean) returns void language sql as $$
      insert into realtime.sent values ($1, $2, $3, $4) $$;`);
  await db.exec((await migration('202611040001_registration.sql')).split('insert into storage.buckets')[0]);
  for (const name of [
    '202611100001_citizen_sos.sql', '202611100002_citizen_sos_photos.sql', '202611100003_citizen_sos_review.sql',
    '202611100004_citizen_sos_missions.sql', '202611100007_citizen_sos_progress.sql',
    '202611100011_admin_live_ops_realtime.sql', '202612150001_live_rescue_locations.sql',
    '202612150002_rescue_route_requests.sql',
    '202612150003_route_to_live_citizen.sql',
    '202612160001_route_to_submitted_sos.sql',
  ]) await db.exec(await migration(name));
  await db.exec(`insert into public.citizen_sos_requests(reference, uid, submission_key, original, status)
    values ('${reference}', 'test-citizen', gen_random_uuid(), '{"location":{"point":{"lat":3,"lng":101}}}', 'assigned');
    insert into public.sos_mission_assignments values ('${reference}', 'test-volunteer', now());
    insert into public.volunteer_applications(uid, profile, status, attempt_id, document_paths) values
      ('test-volunteer', '{}', 'approved', gen_random_uuid(), '{}'),
      ('test-unassigned', '{}', 'approved', gen_random_uuid(), '{}');
    insert into public.sos_reviewers values ('test-reviewer');`);

  await db.exec('set role anon');
  await assert.rejects(reviewerFeed, denied);
  await assert.rejects(publish('citizen', citizenSession, 'start'), denied);
  await signIn('test-citizen', false);
  await assert.rejects(publish('citizen', citizenSession, 'start'), denied);
  await signIn('test-citizen');
  assert.equal(await publish('citizen', citizenSession, 'start'), true);
  await assert.rejects(publish('volunteer', citizenSession, 'start'), denied);
  await assert.rejects(reviewerFeed, denied);
  await assert.rejects(db.query('select * from public.sos_live_locations'), denied);
  await signIn('test-unassigned');
  await assert.rejects(publish('volunteer', secondSession, 'start'), denied);
  await assert.rejects(publish('citizen', secondSession, 'start'), denied);
  await signIn('test-volunteer');
  await assert.rejects(publish('volunteer', volunteerSession, 'start', 91), { code: '22023' });
  await assert.rejects(publish('volunteer', volunteerSession, 'start', 3, 101, '40 seconds'), { code: '22023' });
  assert.equal(await publish('volunteer', volunteerSession, 'start'), true);
  const reserve = async actor => (await db.query(
    'select public.reserve_rescue_route($1, $2) as result',
    [reference, actor],
  )).rows[0].result;
  await assert.rejects(reserve('test-volunteer'), denied);
  await signIn('test-unassigned');
  assert.equal((await db.query('select * from public.read_rescue_route_positions($1)', [reference])).rows.length, 0);
  await signIn('test-citizen');
  assert.equal((await db.query('select * from public.read_rescue_route_positions($1)', [reference])).rows.length, 2);
  await db.exec('reset role; set role service_role');
  assert.equal((await reserve('test-unassigned')).state, 'unavailable');
  await db.exec("reset role; update public.sos_live_locations set observed_at = now() - interval '31 seconds' where participant = 'citizen'; set role service_role");
  assert.deepEqual(await reserve('test-volunteer'), {
    state: 'reserved', origin: { lat: 3.12, lng: 101.55 }, destination: { lat: 3, lng: 101 }, destinationKind: 'submitted_sos',
  });
  assert.equal((await reserve('test-volunteer')).state, 'cooldown');
  await db.exec("reset role; update public.rescue_route_cooldown set requested_at=now()-interval '65 seconds'; update public.sos_live_locations set latitude=3.14 where participant='citizen'; set role service_role");
  assert.equal((await db.query('select public.reserve_rescue_route($1,$2,true) as result', [reference, 'test-volunteer'])).rows[0].result.state, 'unchanged');
  await db.exec("reset role; update public.sos_live_locations set latitude=3,longitude=101 where participant='volunteer'; set role service_role");
  assert.equal((await reserve('test-volunteer')).state, 'positions_close');
  await db.exec("reset role; update public.sos_live_locations set latitude=3.12,longitude=101.55,observed_at=now() where participant='volunteer'");
  await db.exec('reset role; update public.rescue_route_budget set requests = 100; set role service_role');
  assert.equal((await reserve('test-reviewer')).state, 'daily_limit');
  await signIn('test-volunteer');
  assert.equal(await publish('volunteer', secondSession, 'start'), false);
  assert.equal(await publish('volunteer', volunteerSession, 'update', 4), false);

  await db.exec("reset role; update public.sos_live_locations set received_at = now() - interval '6 seconds'");
  await signIn('test-volunteer');
  assert.equal(await publish('volunteer', secondSession, 'start', 3.13), true);
  assert.equal(await publish('volunteer', volunteerSession, 'stop'), true);
  assert.equal(await publish('volunteer', volunteerSession, 'update', 4), false);
  await db.exec("reset role; update public.sos_live_locations set received_at = now() - interval '6 seconds'");
  await signIn('test-volunteer');
  assert.equal(await publish('volunteer', secondSession, 'update', 3.14), true);
  await signIn('test-reviewer');
  const { rows } = await reviewerFeed();
  assert.equal(rows.length, 2);
  assert.equal(rows.find(row => row.participant === 'volunteer').latitude, 3.14);
  assert.ok(rows.every(row => !('session_id' in row)));
  await assert.rejects(db.query('select * from public.sos_live_locations'), denied);
  await db.exec("reset role; update public.sos_live_locations set observed_at = now() - interval '91 seconds' where participant = 'citizen'");
  await signIn('test-reviewer');
  assert.deepEqual((await reviewerFeed()).rows.map(row => row.participant), ['volunteer']);
  await db.exec("reset role; update public.volunteer_applications set status = 'pending' where uid = 'test-volunteer'");
  await signIn('test-reviewer');
  assert.equal((await reviewerFeed()).rows.length, 0);
  await db.exec("reset role; update public.volunteer_applications set status = 'approved' where uid = 'test-volunteer'");
  await signIn('test-volunteer');
  assert.equal(await publish('volunteer', secondSession, 'stop'), true);
  assert.equal(await publish('volunteer', secondSession, 'update'), false);
  assert.equal(await publish('volunteer', secondSession, 'start'), false);
  assert.equal(await publish('volunteer', volunteerSession, 'start'), true);
  await db.query("update public.citizen_sos_requests set status = 'completed' where reference = $1", [reference])
    .then(() => assert.fail('Direct case update was allowed'), error => assert.equal(error.code, '42501'));
  await db.exec("reset role; update public.citizen_sos_requests set status = 'completed'");
  assert.equal((await db.query('select * from public.sos_live_locations')).rows.length, 0);
  assert.equal((await db.query('select * from public.rescue_route_cooldown')).rows.length, 0);
  assert.deepEqual((await db.query('select original from public.citizen_sos_requests')).rows[0].original,
    { location: { point: { lat: 3, lng: 101 } } });
  const changes = (await db.query("select payload, topic, private from realtime.sent where event = 'locations-changed'")).rows;
  assert.ok(changes.length > 0);
  assert.ok(changes.every(change => change.topic === 'admin:live-ops' && change.private && Object.keys(change.payload).length === 0));
  await signIn('test-volunteer');
  await assert.rejects(publish('volunteer', volunteerSession, 'start'), denied);
  console.log('PASS case ownership, reviewer access, coordinate validation, movement, expiry, stop, completion and private broadcasts');
} finally {
  await db.close();
}
