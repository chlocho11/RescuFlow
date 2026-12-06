import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMonitoringReadings, createMonitoringNotificationSync } from './monitoring-notification-sync.mjs';
import { createMonitoringRefresh } from './jps-refresh-server.mjs';
const at = '2026-12-07T03:00:00Z';
const now = () => Date.parse(at);
const waterStations = [{ historyKey: 'DESAKEMUNING', gaugeId: '3015488', name: 'Water station', lat: 3.021509, lng: 101.524216 }];
const rainStations = [{ state: 'SEL', historyKey: 'DESAKEMUNING', name: 'Rain station', lat: 3.021509, lng: 101.524216 }];
const waterRow = { historyKey: 'DESAKEMUNING', gaugeId: '3015488', sourceStatus: 'read', observedAt: '2026-12-07T02:50:00Z', levelM: 3,
  thresholds: { alertM: 1, warningM: 2, dangerM: 3 } };
const rainRow = { state: 'SEL', historyKey: 'DESAKEMUNING', sourceStatus: 'read', observedAt: '2026-12-07T02:50:00Z', oneHourMm: 11 };
const snapshot = (...stations) => ({ schemaVersion: 1, retrievedAt: at, stations });
const snapshots = () => ({ water: snapshot(structuredClone(waterRow)), rain: snapshot(structuredClone(rainRow)) });
const env = { MONITORING_NOTIFICATION_SYNC_ENABLED: 'true', SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'TEST-ONLY-secret' };
const build = values => buildMonitoringReadings({ waterStations, rainStations, snapshots: values, now });

test('maps only actual measured source values to catalogue identity and coordinates', () => {
  const rows = build(snapshots());
  assert.deepEqual(rows, [
    { stationId: 'jps-DESAKEMUNING', kind: 'water', stationName: 'Water station', lat: 3.021509, lng: 101.524216, value: 3,
      observedAt: '2026-12-07T02:50:00Z', thresholds: { alertM: 1, warningM: 2, dangerM: 3 } },
    { stationId: 'jps-rain-SEL-DESAKEMUNING', kind: 'rainfall', stationName: 'Rain station', lat: 3.021509, lng: 101.524216, value: 11, observedAt: '2026-12-07T02:50:00Z' },
  ]);
});

test('excludes stale, future, unavailable, historical and sample source rows without fabricating timestamps', () => {
  for (const change of [{ observedAt: '2026-12-07T02:30:00Z' }, { observedAt: '2026-12-07T03:00:01Z' },
    { sourceStatus: 'unavailable' }, { historicalPeak: true }, { sample: true }, { levelM: null }, { levelM: -9999 }]) {
    const values = snapshots(); Object.assign(values.water.stations[0], change);
    assert.deepEqual(build(values).map(row => row.kind), ['rainfall']);
  }
});

test('rejects duplicate or unknown identities and excludes unordered water thresholds', () => {
  assert.throws(() => build({ water: snapshot(waterRow, waterRow) }), /identity/i);
  assert.throws(() => build({ water: snapshot({ ...waterRow, historyKey: 'untrusted' }) }), /identity/i);
  const values = snapshots(); values.water.stations[0].thresholds.warningM = 3;
  assert.deepEqual(build(values).map(row => row.kind), ['rainfall']);
  values.rain.stations[0].oneHourMm = -1;
  assert.deepEqual(build(values), []);
});

test('sync is default-off and missing config or empty fresh readings never sends HTTP', async () => {
  for (const [config, values, status] of [[{}, snapshots(), 'disabled'],
    [{ MONITORING_NOTIFICATION_SYNC_ENABLED: 'true' }, snapshots(), 'unavailable'], [env, {}, 'empty']]) {
    const sync = createMonitoringNotificationSync({ env: config, waterStations, rainStations, now,
      fetcher: () => assert.fail('No request allowed') });
    assert.equal((await sync({ snapshotId: 'TEST-ONLY-sync', snapshots: values })).status, status);
  }
});

test('service-only RPC uses one bounded POST and reports queued events, never delivered banners', async () => {
  const requests = [];
  const sync = createMonitoringNotificationSync({ env, waterStations, rainStations, now, fetcher: async (url, options) => {
    requests.push({ url, options });
    return new Response(JSON.stringify({ snapshotId: 'TEST-ONLY-sync', accepted: 2, ignored: 0, notifications: 2 }));
  } });
  const result = await sync({ snapshotId: 'TEST-ONLY-sync', snapshots: snapshots() });
  assert.deepEqual(result, { status: 'synced', accepted: 2, ignored: 0, eventsCreated: 2 });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://example.supabase.co/rest/v1/rpc/ingest_monitoring_snapshot');
  assert.equal(requests[0].options.method, 'POST');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer TEST-ONLY-secret');
  assert.equal(requests[0].options.headers.apikey, 'TEST-ONLY-secret');
  assert.ok(requests[0].options.signal instanceof AbortSignal);
  const body = JSON.parse(requests[0].options.body);
  assert.equal(body.p_snapshot_id, 'TEST-ONLY-sync');
  assert.equal(body.p_readings.length, 2);
  assert.equal(JSON.stringify(result).includes('secret'), false);
});

test('network or invalid RPC responses are safe failed status, with no retries', async () => {
  for (const reply of [() => { throw Error('private detail'); }, () => new Response('bad', { status: 503 }),
    () => new Response('{}'), () => new Response(JSON.stringify({ snapshotId: 'wrong', accepted: 2, ignored: 0, notifications: 2 }))]) {
    let requests = 0;
    const sync = createMonitoringNotificationSync({ env, waterStations, rainStations, now, fetcher: async () => { requests++; return reply(); } });
    assert.deepEqual(await sync({ snapshotId: 'TEST-ONLY-fail', snapshots: snapshots() }), { status: 'failed' });
    assert.equal(requests, 1);
  }
});

test('manual refresh forwards only newly collected persisted source, never retained failure data', async () => {
  const forwarded = [];
  const values = snapshots();
  const refresh = createMonitoringRefresh({ waterStations, rainStations, now, readSnapshot: async kind => values[kind], writeSnapshot: async () => {},
    waterCollector: async () => values.water, rainCollector: async () => { throw Error('source offline'); },
    notificationSync: async value => { forwarded.push(value); return { status: 'synced', accepted: 1, ignored: 0, eventsCreated: 1 }; } });
  const result = await refresh();
  assert.equal(result.ok, true); assert.equal(result.partial, true);
  assert.equal(result.notificationSync.status, 'synced');
  assert.equal(forwarded.length, 1);
  assert.deepEqual(Object.keys(forwarded[0].snapshots), ['water']);
  assert.deepEqual(forwarded[0].snapshots.water, values.water);
  assert.equal((await refresh()).notificationSync.status, 'synced');
  assert.equal(forwarded.length, 1);
});

test('notification failure does not undo a successful local reading refresh or expose secrets', async () => {
  const values = snapshots();
  const refresh = createMonitoringRefresh({ waterStations, rainStations, now, readSnapshot: async kind => values[kind], writeSnapshot: async () => {},
    waterCollector: async () => values.water, rainCollector: async () => values.rain,
    notificationSync: async () => { throw Error('private credential detail'); } });
  const result = await refresh();
  assert.equal(result.ok, true);
  assert.deepEqual(result.notificationSync, { status: 'failed' });
  assert.equal(JSON.stringify(result).includes('credential'), false);
});

test('manual refresh never queues retained snapshots when both sources or publication fail', async () => {
  const values = snapshots();
  for (const sourceFails of [true, false]) {
    const refresh = createMonitoringRefresh({ waterStations, rainStations, now, readSnapshot: async kind => values[kind],
      writeSnapshot: async () => { throw Error('cannot publish'); },
      waterCollector: async () => { if (sourceFails) throw Error('offline'); return values.water; },
      rainCollector: async () => { if (sourceFails) throw Error('offline'); return values.rain; },
      notificationSync: () => assert.fail('Retained data must not enter notification pipeline') });
    assert.equal((await refresh()).ok, false);
  }
});

test('forged catalogue fields cannot change notification location and bad gauge identity is rejected', () => {
  const values = snapshots();
  Object.assign(values.water.stations[0], { lat: 80, lng: -150, stationName: 'Forged' });
  const rows = build(values);
  assert.equal(rows[0].lat, 3.021509);
  assert.equal(rows[0].stationName, 'Water station');
  values.water.stations[0].gaugeId = 'fake';
  assert.throws(() => build(values), /identity/i);
});

test('invalid server URL and frontend-only credentials cannot activate a service request', async () => {
  for (const config of [{ ...env, SUPABASE_URL: 'http://example.supabase.co' }, { ...env, SUPABASE_URL: 'https://user:secret@example.supabase.co' },
    { MONITORING_NOTIFICATION_SYNC_ENABLED: 'true', VITE_SUPABASE_URL: env.SUPABASE_URL, VITE_SUPABASE_SERVICE_ROLE_KEY: 'unsafe' }]) {
    const sync = createMonitoringNotificationSync({ env: config, waterStations, rainStations, now,
      fetcher: () => assert.fail('Unsafe configuration must not send') });
    assert.equal((await sync({ snapshotId: 'TEST-ONLY-invalid-config', snapshots: snapshots() })).status, 'unavailable');
  }
});
