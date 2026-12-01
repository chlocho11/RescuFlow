import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMonitoringRefresh, createSnapshotStorage, monitoringRefreshPlugin } from './jps-refresh-server.mjs';

const timestamp = '2026-12-01T10:00:00+08:00';
const waterStations = [{ historyKey: 'water' }];
const rainStations = [{ state: 'SEL', historyKey: 'rain' }];
const snapshot = stations => ({ schemaVersion: 1, retrievedAt: timestamp, stations });
const water = (levelM = 1, observedAt = timestamp) => snapshot([{ historyKey: 'water', levelM, observedAt, sourceStatus: 'read' }]);
const rain = (oneHourMm = 0, observedAt = timestamp) => snapshot([{ state: 'SEL', historyKey: 'rain', oneHourMm, observedAt, sourceStatus: 'read' }]);
function setup(options = {}) {
  const saved = { water: water(), rain: rain(44, '2026-11-30T07:15:00+08:00') };
  saved.rain.stations[0].historicalPeak = true;
  saved.rain.stations[0].historicalArea = 'Subang Jaya';
  const writes = [];
  let calls = 0;
  const refresh = createMonitoringRefresh({ waterStations, rainStations, now: () => Date.parse(timestamp),
    readSnapshot: async kind => saved[kind], writeSnapshot: async (kind, value) => { writes.push(kind); saved[kind] = value; },
    waterCollector: async () => { calls++; return water(2); }, rainCollector: async () => rain(0), ...options });
  return { refresh, saved, writes, calls: () => calls };
}
test('replaces historical rainfall with latest measured zero and removes historical markers', async () => {
  const { refresh, saved } = setup();
  assert.equal((await refresh()).ok, true);
  assert.equal(saved.rain.stations[0].oneHourMm, 0);
  assert.equal(saved.rain.stations[0].historicalPeak, undefined);
  assert.equal(saved.rain.stations[0].observedAt, timestamp);
});
test('deduplicates concurrent requests and reuses the result throughout cooldown', async () => {
  let release;
  const blocked = new Promise(resolve => { release = resolve; });
  const { refresh } = setup({ waterCollector: () => blocked });
  const first = refresh();
  assert.equal(refresh(), first);
  release(water(2));
  const result = await first;
  assert.deepEqual(await refresh(), result);
});
test('partial source failure retains the prior numeric reading and original observation time', async () => {
  const { refresh, saved, writes } = setup({ rainCollector: async () => { throw Error('offline'); } });
  const previous = structuredClone(saved.rain);
  const result = await refresh();
  assert.equal(result.ok, true);
  assert.equal(result.partial, true);
  assert.deepEqual(saved.rain, previous);
  assert.deepEqual(writes, ['water']);
});
test('all-source failure leaves both files unchanged, including cooldown on failed attempts', async () => {
  let calls = 0;
  const failure = async () => { calls++; throw Error('offline'); };
  const { refresh, writes } = setup({ waterCollector: failure, rainCollector: failure });
  assert.equal((await refresh()).ok, false);
  assert.equal((await refresh()).ok, false);
  assert.equal(calls, 2);
  assert.deepEqual(writes, []);
});
test('never overwrites a newer valid observation with an older, future or missing reading', async () => {
  for (const value of [water(5, '2026-11-29T07:00:00+08:00'), water(5, '2026-12-02T07:00:00+08:00'), water(null)]) {
    const { refresh, saved } = setup({ waterCollector: async () => value });
    await refresh();
    assert.equal(saved.water.stations[0].levelM, 1);
    assert.equal(saved.water.stations[0].observedAt, timestamp);
  }
});
test('rejects unexpected station identities and duplicate rows', async () => {
  for (const value of [snapshot([{ historyKey: 'wrong', levelM: 1, observedAt: timestamp, sourceStatus: 'read' }]),
    snapshot([...water().stations, ...water().stations])]) {
    const { refresh, saved } = setup({ waterCollector: async () => value });
    assert.equal((await refresh()).partial, true);
    assert.equal(saved.water.stations[0].levelM, 1);
  }
});
test('write failure keeps the failed dataset untouched and reports the successful dataset as partial', async () => {
  const writes = [];
  const { refresh } = setup({ writeSnapshot: async kind => {
    if (kind === 'rain') throw Error('file locked');
    writes.push(kind);
  } });
  const result = await refresh();
  assert.equal(result.ok, true);
  assert.equal(result.partial, true);
  assert.deepEqual(writes, ['water']);
});
test('a new explicit request is permitted after the cooldown expires', async () => {
  let time = Date.parse(timestamp), calls = 0;
  const { refresh } = setup({ now: () => time, waterCollector: async () => { calls++; return water(); } });
  await refresh();
  time += 15 * 60_000 - 1;
  await refresh();
  assert.equal(calls, 1);
  time++;
  await refresh();
  assert.equal(calls, 2);
});
test('synchronous collector failure returns a defined failure for subsequent cooldown requests', async () => {
  const { refresh } = setup({ waterCollector: () => { throw Error('offline'); }, rainCollector: () => { throw Error('offline'); } });
  const first = await refresh();
  assert.equal(first.ok, false);
  assert.deepEqual(await refresh(), first);
});
test('overall deadline aborts upstream work while retaining previous snapshots', async () => {
  const collector = async (_stations, { fetcher }) => {
    await new Promise(resolve => setTimeout(resolve, 15));
    await fetcher('https://example.invalid');
    assert.fail('deadline must prevent fetch');
  };
  const { refresh, writes } = setup({ requestBudgetMs: 1, waterCollector: collector, rainCollector: collector,
    fetcher: () => assert.fail('no fetch after deadline') });
  assert.equal((await refresh()).ok, false);
  assert.deepEqual(writes, []);
});
test('plugin middleware rejects foreign origins, non-POST calls and unsupported bodies without collecting', async () => {
  let middleware;
  const plugin = monitoringRefreshPlugin({ refresh: async () => { throw Error('should not run'); } });
  plugin.configureServer({ middlewares: { use: fn => { middleware = fn; } } });
  for (const [method, headers, status] of [
    ['POST', { host: '127.0.0.1:5173', origin: 'https://evil.example' }, 403],
    ['GET', { host: '127.0.0.1:5173' }, 405],
    ['POST', { host: '127.0.0.1:5173', 'content-type': 'text/plain', 'content-length': '1' }, 415],
  ]) {
    const response = { setHeader() {}, end() {}, statusCode: 0 };
    await middleware({ url: '/api/monitoring/refresh', method, headers }, response, () => assert.fail('unexpected next'));
    assert.equal(response.statusCode, status);
  }
});
test('immutable snapshot storage publishes new filenames and reads latest valid generation without replacing originals', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'rescuflow-snapshot-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const baseFiles = { water: join(directory, 'base-water.json'), rain: join(directory, 'base-rain.json') };
  await writeFile(baseFiles.water, JSON.stringify(water(1)));
  await writeFile(baseFiles.rain, JSON.stringify(rain(44)));
  const versions = join(directory, 'latest');
  const store = createSnapshotStorage({ directory: versions, baseFiles, waterStations, rainStations, now: () => Date.parse(timestamp) });
  assert.equal((await store.readSnapshot('water')).stations[0].levelM, 1);
  await store.writeSnapshot('water', water(2));
  await store.writeSnapshot('water', water(3));
  assert.equal((await store.readSnapshot('water')).stations[0].levelM, 3);
  assert.equal(JSON.parse(await readFile(baseFiles.water, 'utf8')).stations[0].levelM, 1);
  assert.equal((await readdir(versions)).length, 2);
  await writeFile(join(versions, 'water-9999999999999-00000000-0000-4000-8000-000000000000.json'), '{broken');
  assert.equal((await store.readSnapshot('water')).stations[0].levelM, 3);
  await assert.rejects(() => store.writeSnapshot('water', snapshot([{ historyKey: 'wrong' }])));
  assert.equal((await store.readSnapshot('water')).stations[0].levelM, 3);
});
test('snapshot GET returns latest validated data without starting upstream collection', async () => {
  let middleware, body;
  const plugin = monitoringRefreshPlugin({ refresh: () => assert.fail('GET must not refresh'), readSnapshot: async kind => kind === 'water' ? water(3) : rain(0) });
  plugin.configureServer({ middlewares: { use: fn => { middleware = fn; } } });
  const response = { setHeader() {}, end(value) { body = JSON.parse(value); }, statusCode: 0 };
  await middleware({ url: '/data/jps-water-levels.json?fresh=1', method: 'GET', headers: { host: '127.0.0.1:5173' } }, response, () => assert.fail('must be served'));
  assert.equal(response.statusCode, 200);
  assert.equal(body.stations[0].levelM, 3);
  let next = false;
  await middleware({ url: '/data/../secrets.json', method: 'GET', headers: {} }, response, () => { next = true; });
  assert.equal(next, true);
});
test('production builds emit the same latest snapshots without starting upstream collection', async () => {
  const emitted = [];
  const plugin = monitoringRefreshPlugin({ refresh: () => assert.fail('build must not refresh'), readSnapshot: async kind => kind === 'water' ? water(3) : rain(0) });
  await plugin.generateBundle.call({ emitFile: asset => emitted.push(asset), warn: message => assert.fail(message) });
  assert.deepEqual(emitted.map(asset => asset.fileName), ['data/jps-water-levels.json', 'data/jps-rainfall.json']);
  assert.equal(JSON.parse(emitted[0].source).stations[0].levelM, 3);
});
