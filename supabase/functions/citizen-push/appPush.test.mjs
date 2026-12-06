import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAppPush, deliverAppPushBatch } from './appPush.ts';

const now = Date.parse('2026-12-07T01:00:00Z');
const reference = '70000000-0000-4000-8000-000000000001';
const job = (overrides = {}) => ({ id: 1, notification_id: '80000000-0000-4000-8000-000000000001',
  device_id: '90000000-0000-4000-8000-000000000001', kind: 'chat', role: 'citizen', reference,
  title: 'PRIVATE INPUT', body: 'PRIVATE CHAT BODY', details: {}, area: null, severity: null,
  expires_at: new Date(now + 60_000).toISOString(), ...overrides });

test('chat routes to the authorised role and never relays raw message/title content', () => {
  const citizen = buildAppPush(job(), now);
  assert.equal(citizen.payload.path, `/chat/${reference}`);
  assert.equal(citizen.payload.version, 1);
  assert.equal(citizen.ttl, 60);
  assert.doesNotMatch(JSON.stringify(citizen.payload), /PRIVATE/);
  assert.equal(buildAppPush(job({ role: 'volunteer' }), now).payload.path, `/volunteer/chat/${reference}`);
  assert.equal(buildAppPush(job({ role: 'admin' }), now), null);
});

test('mission and reviewer routes are fixed and details only select a known mission tab', () => {
  assert.equal(buildAppPush(job({ kind: 'mission', role: 'volunteer', details: { status: 'approved' } }), now).payload.path,
    `/volunteer/missions?case=${reference}&tab=available`);
  assert.equal(buildAppPush(job({ kind: 'mission', role: 'volunteer', details: { status: 'en_route' } }), now).payload.path,
    `/volunteer/missions?case=${reference}&tab=active`);
  assert.equal(buildAppPush(job({ kind: 'mission', role: 'volunteer', details: { status: 'evil' } }), now).payload.path, '/volunteer/missions');
  assert.equal(buildAppPush(job({ kind: 'admin_review', role: 'admin' }), now).payload.path, `/admin/sos/${reference}`);
  assert.equal(buildAppPush(job({ kind: 'admin_review', role: 'citizen' }), now), null);
});

test('station alerts require known severity and a public area, retaining no private details', () => {
  const value = buildAppPush(job({ kind: 'monitoring_water', role: 'volunteer', area: 'Klang', severity: 'danger',
    details: { latitude: 3.123, phone: 'PRIVATE PHONE' } }), now);
  assert.equal(value.payload.path, '/volunteer/alerts');
  assert.equal(value.payload.severity, 'danger');
  assert.match(value.payload.title, /^⛔ /);
  assert.match(value.payload.body, /Klang/);
  assert.doesNotMatch(JSON.stringify(value.payload), /latitude|PHONE|3\.123/);
  assert.equal(buildAppPush(job({ kind: 'monitoring_rainfall', area: 'Klang', severity: 'low' }), now), null);
  assert.equal(buildAppPush(job({ kind: 'monitoring_water', area: null, severity: 'warning' }), now), null);
  assert.equal(buildAppPush(job({ kind: 'monitoring_water', role: 'admin', area: 'Klang', severity: 'warning' }), now).payload.path, '/admin/alerts');
  assert.match(buildAppPush(job({ kind: 'monitoring_rainfall', role: 'citizen', area: 'Klang', severity: 'warning' }), now).payload.title, /^⚠️ /);
});

test('invalid/expired jobs are dropped and valid TTL is bounded', () => {
  for (const expires_at of ['invalid', new Date(now).toISOString(), new Date(now - 1).toISOString()]) {
    assert.equal(buildAppPush(job({ expires_at }), now), null);
  }
  assert.equal(buildAppPush(job({ notification_id: '../escape' }), now), null);
  assert.equal(buildAppPush(job({ reference: 'https://evil.test' }), now), null);
  assert.equal(buildAppPush(job({ kind: 'unknown' }), now), null);
  assert.equal(buildAppPush(job({ expires_at: new Date(now + 3600_000).toISOString() }), now).ttl, 300);
});

function dependencies(jobs, overrides = {}) {
  const calls = [];
  const deps = { now: () => now, claim: async () => jobs,
    loadDevice: async id => ({ endpoint: 'https://fcm.googleapis.com/TEST-ONLY', p256dh: 'TEST-ONLY', auth_key: 'TEST-ONLY' }),
    current: async () => true, send: async (...args) => { calls.push(['send', ...args]); },
    delivered: async id => { calls.push(['delivered', id]); },
    removeDevice: async id => { calls.push(['remove', id]); }, ...overrides };
  return { deps, calls };
}

test('delivery rechecks eligibility before external send and records only confirmed acknowledgements', async () => {
  const valid = dependencies([job()]);
  assert.deepEqual(await deliverAppPushBatch(valid.deps), { claimed: 1, sent: 1, failed: 0 });
  assert.equal(valid.calls[0][0], 'send');
  assert.deepEqual(valid.calls[1], ['delivered', 1]);
  const withdrawn = dependencies([job()], { current: async () => false });
  await deliverAppPushBatch(withdrawn.deps);
  assert.equal(withdrawn.calls.length, 0);
});

test('provider failures are not retried and only permanently invalid endpoints are removed', async () => {
  for (const statusCode of [410, 500]) {
    const setup = dependencies([job()], { send: async () => { throw { statusCode }; } });
    assert.deepEqual(await deliverAppPushBatch(setup.deps), { claimed: 1, sent: 0, failed: 1 });
    assert.equal(setup.calls.some(call => call[0] === 'delivered'), false);
    assert.equal(setup.calls.some(call => call[0] === 'remove'), statusCode === 410);
  }
});

test('expired and malformed jobs cannot reach a provider or delivery receipt', async () => {
  const setup = dependencies([job({ expires_at: new Date(now - 1).toISOString() }), job({ role: 'other' })]);
  assert.deepEqual(await deliverAppPushBatch(setup.deps), { claimed: 2, sent: 0, failed: 0 });
  assert.equal(setup.calls.length, 0);
});

test('expiry and failed eligibility during the trusted recheck never reach the provider', async () => {
  let clock = now;
  const expired = dependencies([job()], { now: () => clock, current: async () => { clock += 61_000; return true; } });
  assert.deepEqual(await deliverAppPushBatch(expired.deps), { claimed: 1, sent: 0, failed: 0 });
  assert.equal(expired.calls.length, 0);
  const unavailable = dependencies([job()], { current: async () => { throw new Error('Unavailable'); } });
  assert.deepEqual(await deliverAppPushBatch(unavailable.deps), { claimed: 1, sent: 0, failed: 1 });
  assert.equal(unavailable.calls.length, 0);
});

test('unknown, non-HTTPS and credential-bearing endpoints never reach the provider', async () => {
  for (const endpoint of ['http://fcm.googleapis.com/test', 'https://evil.test/test',
    'https://user:password@fcm.googleapis.com/test', 'https://fcm.googleapis.com/test#fragment']) {
    const setup = dependencies([job()], { loadDevice: async () => ({ endpoint, p256dh: 'test', auth_key: 'test' }) });
    await deliverAppPushBatch(setup.deps);
    assert.equal(setup.calls.length, 0);
  }
});

test('delivery receipt failures do not trigger a transport retry', async () => {
  const setup = dependencies([job()], { delivered: async () => { throw new Error('Unavailable'); } });
  assert.deepEqual(await deliverAppPushBatch(setup.deps), { claimed: 1, sent: 1, failed: 1 });
  assert.equal(setup.calls.filter(call => call[0] === 'send').length, 1);
});
