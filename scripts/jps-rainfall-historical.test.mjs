import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRainHistory, peakRainSnapshot, areaPeakRainSnapshot } from './jps-rainfall-historical.mjs';

const station = (key, district = 'Klang') => ({ state: 'SEL', historyKey: key, district, name: `Station ${key}`, mapName: `Station ${key}` });
const payload = (s, values) => ({ info: { name: s.name }, values });
const point = (dt, chourly) => ({ dt, chourly });
const day = '2026-11-30';

test('reads measured one-hour totals only on the requested MYT date, retaining zero', () => {
  const s = station('A');
  const result = parseRainHistory(s, payload(s, [point('30/11/2026 15:15', 0), point('30/11/2026 16:00', '40.5'),
    point('01/12/2026 08:00', 90), point('30/11/2026 17:00', -9999), point('31/11/2026 17:00', 25),
    point('30/11/2026 18:00', ''), point('30/11/2026 18:15', null)]), day);
  assert.deepEqual(result.map(row => row.oneHourMm), [0, 40.5]);
  assert.equal(result[1].observedAt, '2026-11-30T16:00:00+08:00');
  assert.throws(() => parseRainHistory(s, { ...payload(s, []), info: { name: 'Another station' } }, day), /identity/);
});

test('selects a single peak instant and never combines each station’s different peak', () => {
  const a = station('A'), b = station('B');
  const histories = [
    { station: a, retrievedAt: '2026-12-01T00:00:00Z', observations: parseRainHistory(a, payload(a, [point('30/11/2026 16:00', 70), point('30/11/2026 17:00', 0)]), day) },
    { station: b, retrievedAt: '2026-12-01T00:00:00Z', observations: parseRainHistory(b, payload(b, [point('30/11/2026 16:00', 5), point('30/11/2026 17:00', 60)]), day) },
  ];
  const result = peakRainSnapshot(histories, day, 'Klang');
  assert.equal(result.historicalSnapshot.observedAt, '2026-11-30T16:00:00+08:00');
  assert.deepEqual(result.stations.map(row => row.oneHourMm), [70, 5]);
});

test('respects peak-selection district and preserves unavailable readings at that instant', () => {
  const a = station('A'), b = station('B', 'Gombak'), c = station('C');
  const histories = [a, b, c].map((s, i) => ({ station: s, retrievedAt: '2026-12-01T00:00:00Z',
    observations: i === 2 ? [] : parseRainHistory(s, payload(s, [point(`30/11/2026 ${i ? '17' : '16'}:00`, i ? 100 : 40)]), day) }));
  const result = peakRainSnapshot(histories, day, 'Klang');
  assert.equal(result.historicalSnapshot.peak.oneHourMm, 40);
  const scoped = peakRainSnapshot(histories, day, { label: 'Selected town stations', stationKeys: ['SEL:B'] });
  assert.equal(scoped.historicalSnapshot.peak.oneHourMm, 100);
  assert.equal(scoped.historicalSnapshot.area, 'Selected town stations');
  assert.deepEqual(result.stations.map(row => row.oneHourMm), [40, null, null]);
  assert.throws(() => peakRainSnapshot(histories, day, 'Missing district'), /No valid/);
});

test('rejects duplicate station identities and duplicate observation timestamps', () => {
  const a = station('A');
  assert.throws(() => parseRainHistory(a, payload(a, [point('30/11/2026 16:00', 5), point('30/11/2026 16:00', 6)]), day), /Duplicate/);
  const row = { station: a, observations: [], retrievedAt: '2026-12-01T00:00:00Z' };
  assert.throws(() => peakRainSnapshot([row, row], day, 'all'), /Duplicate/);
});

test('keeps each approved area at its own peak time and identifies only the measured peak station', () => {
  const histories = [station('A'), station('B', 'Petaling')].map((s, i) => ({ station: s,
    retrievedAt: '2026-12-01T00:00:00Z', observations: parseRainHistory(s, payload(s, [point(`30/11/2026 ${i ? '17' : '16'}:00`, i ? 44 : 2)]), day) }));
  const result = areaPeakRainSnapshot(histories, day, [
    { label: 'Klang', stationKeys: ['SEL:A'] }, { label: 'Subang Jaya', stationKeys: ['SEL:B'] },
  ]);
  assert.deepEqual(result.stations.map(row => row.oneHourMm), [2, 44]);
  assert.deepEqual(result.stations.map(row => row.observedAt), ['2026-11-30T16:00:00+08:00', '2026-11-30T17:00:00+08:00']);
  assert.ok(result.stations.every(row => row.historicalPeak));
  assert.deepEqual(result.historicalSnapshot.areas.map(area => area.area), ['Klang', 'Subang Jaya']);
});
