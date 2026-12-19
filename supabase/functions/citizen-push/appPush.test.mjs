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

test('Warning and Danger banners identify the public station and selected-town distance', () => {
  for (const kind of ['monitoring_water', 'monitoring_rainfall']) for (const severity of ['warning', 'danger']) {
    const result = buildAppPush(job({ kind, severity, area: 'Klang', details: {
      stationName: 'Sungai Test', distanceKm: 2.35, phone: 'PRIVATE', latitude: 3.123,
    } }), now);
    assert.match(result.payload.body, /Sungai Test/);
    assert.match(result.payload.body, /2\.4 km from Klang/);
    assert.doesNotMatch(JSON.stringify(result.payload), /PRIVATE|latitude|3\.123/);
  }
});

test('malformed monitoring distance uses generic legacy fallback without inventing proximity', () => {
  for (const distanceKm of [undefined, null, '', '2', -1, 31, NaN, Infinity]) {
    const result = buildAppPush(job({ kind: 'monitoring_water', severity: 'warning', area: 'Klang',
      details: { stationName: 'Sungai Test', distanceKm } }), now);
    assert.doesNotMatch(result.payload.body, /km from|near you/);
  }
  assert.match(buildAppPush(job({ kind: 'monitoring_water', severity: 'warning', area: 'Klang',
    details: { stationName: 'Sungai Test', distanceKm: 0 } }), now).payload.body, /0 km from Klang/);
});

test('PPS capacity bands and lifecycle events are public and role-routed', () => {
  for (const [band, severity, icon] of [[80, 'warning', '⚠️'], [100, 'danger', '⛔']]) {
    const result = buildAppPush(job({ kind: 'pps', role: 'volunteer', reference: null, area: 'Klang',
      details: { stationId: 'PPS-TEST', stationName: 'Dewan Test', distanceKm: 2, change: 'capacity', occupancyPercent: band, band } }), now);
    assert.ok(result);
    assert.equal(result.payload.severity, severity);
    assert.ok(result.payload.title.startsWith(icon));
    assert.match(result.payload.body, /Dewan Test.*2 km from Klang/);
    assert.match(result.payload.body, new RegExp(`${band}%`));
    assert.equal(result.payload.path, '/volunteer/alerts');
  }
  for (const [change, phrase] of [['opened', /listed as open/], ['closed', /no longer listed as open/]]) {
    const result = buildAppPush(job({ kind: 'pps', role: 'admin', reference: null, area: 'Klang',
      details: { stationName: 'Dewan Test', distanceKm: 2, change, occupancyPercent: null, band: null } }), now);
    assert.match(result.payload.body, phrase);
    assert.equal(result.payload.path, '/admin/alerts');
  }
});

test('PPS rejects missing public metadata and unsupported capacity changes', () => {
  const details = { stationName: 'Dewan Test', distanceKm: 2, change: 'capacity', occupancyPercent: 80, band: 80 };
  for (const change of [{ distanceKm: null }, { stationName: 'bad\nname' }, { band: 70 }, { occupancyPercent: null }, { change: 'unknown' }]) {
    assert.equal(buildAppPush(job({ kind: 'pps', area: 'Klang', details: { ...details, ...change } }), now), null);
  }
});

test('PPS accepts the full 200-character public name contract with bounded OS text', () => {
  const details = { stationName: 'A'.repeat(200), distanceKm: 10, change: 'capacity', occupancyPercent: 100, band: 100 };
  const result = buildAppPush(job({ kind: 'pps', reference: null, area: 'T'.repeat(100), details }), now);
  assert.ok(result);
  assert.ok(result.payload.body.includes('A'.repeat(200)));
  assert.ok(result.payload.body.length <= 500);
  assert.equal(buildAppPush(job({ kind: 'pps', reference: null, area: 'Klang',
    details: { ...details, stationName: 'A'.repeat(201) } }), now), null);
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

test('grouped monitoring reconstructs counts and nearest distance without raw body',()=>{
 const details={grouped:true,pushEligible:true,kind:'rainfall',area:'Klang',stationId:'r-1',stationName:'Station One',distanceKm:2.4,warningCount:3,dangerCount:2,totalCount:5};
 const result=buildAppPush(job({kind:'monitoring_rainfall',reference:null,area:'Klang',severity:'danger',details}),now);
 assert.match(result.payload.body,/2 at Danger/);assert.match(result.payload.body,/3 at Warning/);assert.match(result.payload.body,/2.4 km from Klang/);assert.doesNotMatch(result.payload.body,/PRIVATE/);
 for(const bad of [{...details,totalCount:6},{...details,distanceKm:10.1},{...details,warningCount:-1},{...details,kind:'water'},{...details,pushEligible:false}])assert.equal(buildAppPush(job({kind:'monitoring_rainfall',reference:null,area:'Klang',severity:'danger',details:bad}),now),null);
});
test('grouped PPS50 stays in app while80 and100 use aggregated capacity counts',()=>{
 const details={grouped:true,pushEligible:true,kind:'pps',area:'Klang',stationId:'1',stationName:'Centre One',distanceKm:1,capacity50Count:0,capacity80Count:2,capacity100Count:1,openedCount:0,closedCount:0,warningCount:2,dangerCount:1,totalCount:3};
 const result=buildAppPush(job({kind:'pps',reference:null,area:'Klang',severity:'danger',details}),now);assert.match(result.payload.body,/1 full/);assert.match(result.payload.body,/2 at 80%/);
 const only50={...details,capacity50Count:1,capacity80Count:0,capacity100Count:0,warningCount:0,dangerCount:0,totalCount:1,pushEligible:false};assert.equal(buildAppPush(job({kind:'pps',reference:null,area:'Klang',details:only50}),now),null);
});


test('flood risk uses actual trigger distance beyond old radius and fixed concise copy',()=>{
 const details={level:'high',ruleVersion:'local-risk-v1',originKind:'townCentre',distanceKm:12.4,inputFingerprint:'a'.repeat(32),pushEligible:true};
 const result=buildAppPush(job({kind:'flood_risk',reference:null,area:'Subang Jaya',severity:'danger',details,body:'SECRET STATION'}),now);
 assert.ok(result);assert.equal(result.payload.title,'⛔ High flood risk');assert.match(result.payload.body,/High flood risk detected near Subang Jaya/);assert.match(result.payload.body,/12.4 km from town centre/);
 assert.doesNotMatch(result.payload.body,/SECRET|MET|Avoid|River levels/);
 assert.equal(result.payload.path,'/alerts');
 assert.equal(buildAppPush(job({kind:'flood_risk',reference:null,area:'Subang Jaya',severity:'warning',details}),now),null);
 assert.equal(buildAppPush(job({kind:'flood_risk',reference:null,area:'Subang Jaya',severity:'danger',details:{...details,distanceKm:-1}}),now),null);
 const noPoint=buildAppPush(job({kind:'flood_risk',reference:null,area:'Subang Jaya',severity:'danger',details:{...details,distanceKm:null}}),now);
 assert.ok(noPoint);assert.doesNotMatch(noPoint.payload.body,/km/);
});
test('forecast push validates probability/window and labels midnight dates in MYT',()=>{
 const details={periodId:'one',probability:85,startAt:new Date(now+60000).toISOString(),endAt:new Date(now+3600000).toISOString(),pushEligible:true};
 const result=buildAppPush(job({kind:'rain_forecast',reference:null,area:'Subang Jaya',severity:'warning',details}),now);
 assert.ok(result);assert.equal(result.payload.title,'☔ High chance of rain');assert.match(result.payload.body,/85% chance of rain/);assert.match(result.payload.body,/MYT/);assert.equal(result.payload.severity,'warning');
 for(const probability of [79,101,NaN]) assert.equal(buildAppPush(job({kind:'rain_forecast',reference:null,area:'Subang Jaya',severity:'warning',details:{...details,probability}}),now),null);
 assert.equal(buildAppPush(job({kind:'rain_forecast',reference:null,area:'Subang Jaya',severity:'warning',details:{...details,startAt:new Date(now+7200000).toISOString()}}),now),null);
 const midnight=Date.parse('2026-12-16T15:00:00Z');
 const cross=buildAppPush(job({kind:'rain_forecast',reference:null,area:'Subang Jaya',severity:'warning',expires_at:new Date(midnight+60000).toISOString(),details:{...details,startAt:'2026-12-16T15:30:00Z',endAt:'2026-12-16T17:00:00Z'}}),midnight);
 assert.match(cross.payload.body,/16 Dec/);assert.match(cross.payload.body,/17 Dec/);
});
