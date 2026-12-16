import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseStationHistory, collectStations } from './jps-selangor-manual.mjs';

const station = { gaugeId: '3015402', historyKey: 'DESAKEMUNING', name: 'Sg. Rasau di Taman Desa Kemuning' };
const now = Date.parse('2026-11-20T14:00:00+08:00');
const payload = values => ({ info: { name: station.name, alert: '2.6', warning: '2.8', danger: '3' }, values });

test('selects the latest actual cleaned observation instead of trailing missing placeholders', () => {
  const row = parseStationHistory(station, payload([
    { dt: '20/11/2026 13:30', clean: '2.51' },
    { dt: '20/11/2026 13:45', clean: '-9999' },
    { dt: '20/11/2026 13:50', clean: '0.00' },
    { dt: '20/11/2026 13:55', clean: '-9999' },
    { dt: '20/11/2026 14:15', clean: '2.99' },
  ]), now);
  assert.equal(row.observedAt, '2026-11-20T13:50:00+08:00');
  assert.equal(row.levelM, 0);
  assert.deepEqual(row.thresholds, { alertM: 2.6, warningM: 2.8, dangerM: 3 });
});

test('keeps unavailable when no valid measurement exists and retains the real date of older measurements', () => {
  const missing = parseStationHistory(station, payload([{ dt: '20/11/2026 13:45', clean: '-9999' }]), now);
  assert.equal(missing.levelM, null);
  const older = parseStationHistory(station, payload([
    { dt: '19/11/2026 13:45', clean: '2.1' }, { dt: '20/11/2026 13:45', clean: '-9999' },
  ]), now);
  assert.equal(older.observedAt, '2026-11-19T13:45:00+08:00');
  assert.equal(older.levelM, 2.1);
});

test('accepts legitimate zero/negative gauge levels and rejects malformed dates and station mismatches', () => {
  assert.equal(parseStationHistory(station, payload([{ dt: '20/11/2026 13:45', clean: '0' }]), now).levelM, 0);
  assert.equal(parseStationHistory(station, payload([{ dt: '20/11/2026 13:45', clean: '-0.25' }]), now).levelM, -0.25);
  assert.throws(() => parseStationHistory(station, payload([{ dt: '31/02/2026 13:45', clean: '2' }]), now), /timestamp/);
  assert.throws(() => parseStationHistory(station, { ...payload([]), info: { name: 'Wrong station' } }, now), /identity/);
});

test('invalid thresholds never imply a safety classification', () => {
  const input = payload([{ dt: '20/11/2026 13:45', clean: '2' }]);
  input.info.warning = '0';
  assert.equal(parseStationHistory(station, input, now).thresholds, null);
});

test('partial source failures preserve all station identities with null readings', async () => {
  const second = { ...station, historyKey: 'SECOND' };
  const result = await collectStations([station, second], {
    now: () => now, pauseMs: 0,
    fetcher: async url => url.searchParams.get('station') === 'SECOND'
      ? new Response('unavailable', { status: 503 })
      : Response.json(payload([{ dt: '20/11/2026 13:45', clean: '2.51' }])),
  });
  assert.equal(result.stations.length, 2);
  assert.equal(result.stations[0].levelM, 2.51);
  assert.equal(result.stations[1].sourceStatus, 'unavailable');
  assert.equal(result.stations[1].observedAt, null);
  assert.equal(result.stations[1].levelM, null);
});

test('catalogue covers all 68 verified history keys with district and coordinates', async () => {
  const catalogue = JSON.parse(await readFile(new URL('../user-web/src/components/maps/selangorJpsStations.json', import.meta.url), 'utf8'));
  assert.equal(catalogue.length, 68);
  assert.equal(new Set(catalogue.map(station => station.historyKey)).size, 68);
  assert.equal(new Set(catalogue.map(station => station.district)).size, 9);
  assert.ok(catalogue.every(station => station.lat > 2 && station.lat < 4 && station.lng > 100 && station.lng < 103));
});
