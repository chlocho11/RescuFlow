import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseRainfallTable, collectRainfall } from './jps-rainfall-manual.mjs';

const station = { state: 'SEL', historyKey: 'PEKANMERU', name: 'Pekan Meru', mapName: 'Sg. Binjai di Pekan Meru', district: 'Klang', gaugeId: '3112005' };
const now = Date.parse('2026-11-20T16:15:00+08:00');
function table({ value = '26.0', date = '20/11/2026 16:00:00', key = 'PEKANMERU', name = 'Pekan Meru' } = {}) {
  const cells = ['1', station.gaugeId, name, 'Klang', date, '1', '2', '3', '4', '5', '6', `<a href='/rf-graph/?stationid=${key}'>99.0</a>`, value];
  return '<thead><th>No.</th><th>Station ID</th><th>Station</th><th>District</th><th>Last Updated</th><th>Daily Rainfall</th><th>Rainfall from Midnight</th><th>Total 1 Hour (Now)</th></thead>' +
    "<td data-th='No'>" + cells[0] + '</td>' + cells.slice(1).map(cell => `<td>${cell}</td>`).join('');
}
test('selects Total 1 Hour rather than midnight rainfall despite malformed row markup', () => {
  const rows = parseRainfallTable(table());
  assert.equal(rows.get('PEKANMERU').oneHourMm, 26);
  assert.equal(rows.get('PEKANMERU').observedAt, '2026-11-20T16:00:00+08:00');
  assert.equal(parseRainfallTable(table().replace('Total 1 Hour (Now)', 'Total 1 Hour<br>(Now)')).get('PEKANMERU').oneHourMm, 26);
  assert.throws(() => parseRainfallTable(table().replace('Total 1 Hour (Now)', 'Daily rainfall')), /header/);
});
test('preserves legitimate zero and makes negative, missing, malformed, invalid-date and future observations unavailable', async () => {
  for (const value of ['0', '-9999', '-1', '-', '', 'NaN']) {
    const result = await collectRainfall([station], { now: () => now, fetcher: async () => Response.json({}) });
    assert.equal(result.stations[0].sourceStatus, 'unavailable');
    const rows = parseRainfallTable(table({ value }));
    assert.equal(rows.get('PEKANMERU').oneHourMm, value === '0' ? 0 : null);
  }
  assert.equal(parseRainfallTable(table({ date: '31/02/2026 16:00:00' })).get('PEKANMERU').observedAt, null);
  const result = await collectRainfall([station], { now: () => now, fetcher: async () => new Response(table({ date: '20/11/2026 17:00:00' })) });
  assert.equal(result.stations[0].oneHourMm, null);
});
test('keeps actual older observation time, validates station identity, and preserves partial-region failures', async () => {
  const stations = [station, { ...station, state: 'WLH', historyKey: 'OTHER' }];
  const result = await collectRainfall(stations, { now: () => now, fetcher: async url => url.searchParams.get('state') === 'SEL'
    ? new Response(table({ date: '19/11/2026 19:00:00', value: '0' })) : new Response('offline', { status: 503 }) });
  assert.equal(result.stations.length, 2);
  assert.equal(result.stations[0].oneHourMm, 0);
  assert.equal(result.stations[0].observedAt, '2026-11-19T19:00:00+08:00');
  assert.equal(result.stations[1].oneHourMm, null);
  const wrong = await collectRainfall([station], { now: () => now, fetcher: async () => new Response(table({ name: 'Wrong station' })) });
  assert.equal(wrong.stations[0].sourceStatus, 'unavailable');
});
test('rejects duplicate history keys instead of choosing an arbitrary reading', () => {
  assert.throws(() => parseRainfallTable(table() + table()), /Duplicate/);
});
test('catalogue preserves all 306 region-qualified station identities and blank gauge IDs', async () => {
  const rows = JSON.parse(await readFile(new URL('../user-web/src/components/maps/jpsRainfallStations.json', import.meta.url)));
  assert.equal(rows.length, 306);
  assert.equal(rows.filter(row => row.state === 'SEL').length, 243);
  assert.equal(rows.filter(row => row.state === 'WLH').length, 63);
  assert.equal(rows.filter(row => !row.gaugeId).length, 84);
  assert.equal(new Set(rows.map(row => `${row.state}:${row.historyKey}`)).size, 306);
  assert.ok(rows.every(row => Number.isFinite(row.lat) && Number.isFinite(row.lng) && !('oneHourMm' in row)));
});
