import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deliverAppPushBatch } from './appPush.ts';

// Execute the real Edge entry point with offline transports and environment only.
const require = createRequire(new URL('../../../user-web/package.json', import.meta.url));
const ts = require('typescript');
const source = readFileSync(new URL('./index.ts', import.meta.url), 'utf8');
const executable = ts.transpileModule(source.replace(/^import .*;\r?\n/gm, ''), {
  compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.None },
}).outputText;
const uuid = '70000000-0000-4000-8000-000000000001';
function entry(enabled, options = {}) {
  const calls = [], sent = [];
  let handler;
  const db = {
    rpc: async (name, args) => {
      calls.push(['rpc', name, args]);
      if(name === 'app_notification_push_payload_is_current') return {data:!options.stalePayload,error:null};
      if (name === 'claim_citizen_push_batch') return { data: options.sosStatus ? [{ id: 20, device_id: uuid, status: options.sosStatus }] : [], error: null };
      if (name === 'claim_citizen_weather_push_batch') return { data: options.weather ? [{
        id: 10, device_id: uuid, area: 'Klang', title: 'Thunderstorm warning',
        valid_to: new Date(Date.now() + 60_000).toISOString(), expires_at: new Date(Date.now() + 60_000).toISOString(),
      }] : [], error: null };
      if (name === 'citizen_weather_push_is_current' || name === 'app_notification_push_is_current') return { data: true, error: null };
      if (name === 'claim_app_notification_push_batch') return { data: [{
        id: 1, notification_id: uuid, device_id: uuid, kind: 'chat', role: 'citizen', reference: uuid,
        expires_at: new Date(Date.now() + 60_000).toISOString(), ...options.appJob,
      }], error: null };
      throw new Error('Unexpected RPC');
    },
    from: table => {
      const query = { select: columns => { calls.push(['select', table, columns]); return query; },
        update: values => { calls.push(['update', table, values]); return query; },
        delete: () => { calls.push(['delete', table]); return query; },
        eq: (column, value) => { calls.push(['eq', table, column, value]); return query; }, is: async () => ({ error: null }),
        maybeSingle: async () => ({ data: { endpoint: 'https://fcm.googleapis.com/TEST-ONLY', p256dh: 'TEST-ONLY', auth_key: 'TEST-ONLY', app_role: options.role ?? 'citizen' }, error: null }),
        then: resolve => resolve({ error: null }),
      };
      return query;
    },
  };
  const Deno = { env: { get: name => name === 'APP_NOTIFICATION_PUSH_ENABLED' ? enabled : 'TEST-ONLY' }, serve: fn => { handler = fn; } };
  const webPush = { sendNotification: async (_subscription, body, config) => {
    sent.push({ payload: JSON.parse(body), config });
    if (options.failSend) throw { statusCode: 500 };
  } };
  new Function('createClient', 'webPush', 'deliverAppPushBatch', 'Deno', executable)(() => db, webPush, deliverAppPushBatch, Deno);
  return { calls, sent, run: () => handler(new Request('https://edge.example.test', { method: 'POST', headers: { Authorization: 'Bearer TEST-ONLY' } })) };
}

test('Edge sender default-off never touches new schema/RPCs, preserving legacy weather', async () => {
  const e = entry(undefined, { weather: true });
  assert.equal((await e.run()).status, 204);
  assert.equal(e.calls.some(call => call[1] === 'claim_app_notification_push_batch'), false);
  assert.equal(e.calls.some(call => call[2]?.includes?.('app_role')), false);
  assert.equal(e.sent.length, 1);
  assert.equal(e.sent[0].payload.kind, 'weather');
  assert.equal('role' in e.sent[0].payload, false);
});

test('Edge sender explicitly enabled drains shared events and saves provider acknowledgement', async () => {
  const e = entry('true');
  assert.equal((await e.run()).status, 204);
  assert.equal(e.sent.length, 1);
  assert.equal(e.sent[0].payload.path, `/chat/${uuid}`);
  assert.equal(e.sent[0].config.timeout, 8000);
  assert.ok(e.sent[0].config.TTL <= 300);
  assert.ok(e.calls.some(call => call[0] === 'update' && call[1] === 'app_notification_deliveries'));
});

test('real Edge sender delivers PPS capacity and monitoring station distance through shared jobs', async () => {
  for (const appJob of [
    { kind: 'pps', reference: null, area: 'Klang', details: { stationName: 'Dewan Test', distanceKm: 2, change: 'capacity', band: 80, occupancyPercent: 85 } },
    { kind: 'monitoring_water', reference: null, severity: 'danger', area: 'Klang', details: { stationName: 'Sungai Test', distanceKm: 2 } },
  ]) {
    const e = entry('true', { appJob });
    assert.equal((await e.run()).status, 204);
    assert.equal(e.sent.length, 1);
    assert.equal(e.sent[0].payload.kind, appJob.kind);
    assert.match(e.sent[0].payload.body, /2 km from Klang/);
    assert.equal(e.sent[0].payload.path, '/alerts');
    assert.ok(e.calls.some(call => call[0] === 'update' && call[1] === 'app_notification_deliveries'));
  }
});

test('Edge sender never acknowledges a failed provider call and does not retry it', async () => {
  const e = entry('true', { failSend: true });
  await e.run();
  assert.equal(e.sent.length, 1);
  assert.equal(e.calls.some(call => call[0] === 'update' && call[1] === 'app_notification_deliveries'), false);
});

test('Edge sender reads legacy weather role only after shared schema activation', async () => {
  const e = entry('true', { weather: true, role: 'volunteer' });
  await e.run();
  assert.equal(e.sent.find(item => item.payload.kind === 'weather').payload.role, 'volunteer');
});

test('legacy rejected SOS sends the fixed review-note message without new schema when disabled', async () => {
  const e = entry(undefined, { sosStatus: 'rejected' });
  await e.run();
  assert.equal(e.sent.length, 1);
  assert.equal(e.sent[0].payload.body, 'Your SOS was not approved. Open RescuFlow for the review note.');
  assert.equal(e.calls.some(call => call[2]?.includes?.('app_role')), false);
});

test('enabled legacy SOS skips devices that switched away from Citizen, without an acknowledgement', async () => {
  for (const role of ['volunteer', 'admin']) {
    const e = entry('true', { sosStatus: 'approved', role });
    await e.run();
    assert.equal(e.sent.filter(item => item.payload.tag === 'rescuflow-sos-20').length, 0);
    assert.equal(e.calls.some(call => call[0] === 'delete' && call[1] === 'citizen_push_queue'), false);
    assert.ok(e.calls.some(call => call[0] === 'select' && call[2].includes('app_role')));
  }
});

test('enabled legacy SOS retains Citizen delivery', async () => {
  const e = entry('true', { sosStatus: 'approved', role: 'citizen' });
  await e.run();
  assert.equal(e.sent.filter(item => item.payload.tag === 'rescuflow-sos-20').length, 1);
});


test('weather push keeps location and validity without source branding', async () => {
  const e = entry(undefined, { weather: true });
  await e.run();
  assert.match(e.sent[0].payload.body, /Klang: Thunderstorm warning/);
  assert.match(e.sent[0].payload.body, /Valid until/);
  assert.doesNotMatch(e.sent[0].payload.body, /MET|Malaysia|data\.gov|source/i);
});

test('local weather claimed payload must still match before transport',async()=>{
 const details={periodId:'TEST-period',probability:85,startAt:new Date().toISOString(),endAt:new Date(Date.now()+3600000).toISOString(),pushEligible:true};
 const appJob={kind:'rain_forecast',reference:null,area:'Subang Jaya',severity:'warning',details};
 const e=entry('true',{appJob});await e.run();assert.equal(e.sent.length,1);
 const recheck=e.calls.find(call=>call[1]==='app_notification_push_payload_is_current');assert.deepEqual(recheck[2].p_details,details);assert.ok(recheck[2].p_expires_at);
 const changed=entry('true',{appJob,stalePayload:true});await changed.run();assert.equal(changed.sent.length,0);
});


test('renamed delivery storage preserves Web Push payloads and acknowledges the matching primary keys', async () => {
  const e = entry('true', { weather: true, sosStatus: 'assigned' });
  assert.equal((await e.run()).status, 204);
  assert.equal(e.sent.length, 3);
  const deviceColumns = e.calls.filter(call => call[0] === 'select' && call[1] === 'citizen_push_devices').map(call => call[2]);
  assert.ok(deviceColumns.every(columns => columns.includes('endpoint:push_endpoint,p256dh:push_public_key,auth_key:push_auth_secret')));
  assert.ok(e.calls.some(call => call[0] === 'eq' && call[1] === 'citizen_push_queue' && call[2] === 'push_delivery_id' && call[3] === 20));
  assert.ok(e.calls.some(call => call[0] === 'eq' && call[1] === 'citizen_weather_push_deliveries' && call[2] === 'weather_delivery_id' && call[3] === 10));
  assert.ok(e.calls.some(call => call[0] === 'eq' && call[1] === 'app_notification_deliveries' && call[2] === 'notification_delivery_id' && call[3] === 1));
  assert.ok(e.calls.filter(call => call[0] === 'eq' && call[1] === 'citizen_push_devices').every(call => call[2] === 'push_device_id'));
  assert.ok(e.sent.some(item => item.payload.body === 'A volunteer accepted your SOS.' && !('kind' in item.payload)));
});
