import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseDashboard, joinShelters, collectShelters, updateShelterFile } from './jkm-shelters-manual.mjs';

const region = { state: 'SEL', code: '10', name: 'Selangor' };
const page = (count = 1, b = '1', date = '20 Nov 2026, 11:28 PM') => `<div>Dikemaskini pada ${date}</div>
 <h6>PPS BUKA</h6><h5>${count}</h5><div id="mapBuka" data-bs-negeri="10" data-bs-bencana="${b}"></div>
 <table class="table-senarai-pps" data-bs-a='10' data-bs-b='${b}' data-bs-seasonmain-id='221' data-bs-seasonnegeri-id='1442'></table>`;
const point = { id: 1, name: 'SEKOLAH A', latti: 3.1, longi: 101.4, negeri: 'Selangor', daerah: 'Klang', mukim: 'Meru', bencana: 'Banjir', mangsa: 0, keluarga: 0, kapasiti: 999 };
const row = { id: '1', idnegeri: '10', nama: 'SEKOLAH A', negeri: 'Selangor', daerah: 'Klang', mukim: 'Meru', buka: '18 Nov', kapasiti: '125.5%', kapasitiDouble: 251, mangsa: '0', keluarga: '0' };

test('reads actual page parameters and MYT source update time without confusing it with capture time', () => {
  const parsed = parseDashboard(page(), region);
  assert.equal(parsed.sourceUpdatedAt, '2026-11-20T23:28:00+08:00');
  assert.equal(parsed.b, '1'); assert.equal(parsed.seasonmainId, '221');
  assert.equal(parseDashboard(page(0, '', '{Tiada Data Kemaskini}'), region).sourceUpdatedAt, null);
  assert.throws(() => parseDashboard(page().replace('data-bs-a=\'10\'', 'data-bs-a=\'14\''), region), /region/);
});

test('joins only flood PPS, preserves zero and over-100 occupancy, and excludes demographics', () => {
  const result = joinShelters(region, parseDashboard(page(), region), { points: [point, { ...point, id: 2, bencana: 'Tanah Runtuh' }] }, { ppsbuka: [row] });
  assert.equal(result.length, 1); assert.equal(result[0].occupancyPercent, 125.5);
  assert.equal(result[0].people, 0); assert.equal(result[0].families, 0);
  assert.equal(result[0].openedLabel, '18 Nov'); assert.equal(result[0].active, true);
  assert.equal('lelaki_dewasa' in result[0], false);
});

test('accepts explicit empty dashboard responses but rejects malformed empty responses for an active region', () => {
  assert.deepEqual(joinShelters(region, parseDashboard(page(0, ''), region), [], null), []);
  assert.throws(() => joinShelters(region, parseDashboard(page(), region), [], null), /empty|map|table/);
  assert.throws(() => joinShelters(region, parseDashboard(page(0, ''), region), {}, {}), /map|table/);
});

test('rejects mismatched identities, duplicate rows and invalid coordinates; unavailable metrics are null', () => {
  const config = parseDashboard(page(), region);
  assert.throws(() => joinShelters(region, config, { points: [point] }, { ppsbuka: [{ ...row, daerah: 'Wrong' }] }), /identity/);
  assert.throws(() => joinShelters(region, config, { points: [{ ...point, name: '' }] }, { ppsbuka: [{ ...row, nama: '' }] }), /identity/);
  assert.throws(() => joinShelters(region, config, { points: [point] }, { ppsbuka: [row, row] }), /Duplicate/);
  assert.throws(() => joinShelters(region, config, { points: [{ ...point, latti: 0 }] }, { ppsbuka: [row] }), /coordinate/);
  const result = joinShelters(region, config, { points: [point] }, { ppsbuka: [{ ...row, kapasiti: '', mangsa: '-1', keluarga: '' }] });
  assert.equal(result[0].occupancyPercent, null); assert.equal(result[0].people, null); assert.equal(result[0].families, null);
});

test('a failed regional collection leaves the last successful file unchanged', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'rescuflow-jkm-test-')); const output = join(folder, 'shelters.json');
  await writeFile(output, '{"last":"successful"}');
  await assert.rejects(updateShelterFile(output, { fetcher: async () => new Response('offline', { status: 503 }) }), /HTTP 503/);
  assert.equal(await readFile(output, 'utf8'), '{"last":"successful"}');
});

test('manual collection requests the page-exposed table and map parameters, not fixed season IDs', async () => {
  const result = await collectShelters({ regions: [region], now: () => Date.parse('2026-11-21T00:00:00+08:00'), fetcher: async url => {
    if (url.pathname.includes('/landing/')) return new Response(page().replace("'221'", "'222'"));
    if (url.pathname.endsWith('pusat-buka.php')) return Response.json({ points: [point] });
    assert.equal(url.searchParams.get('seasonmain_id'), '222'); return Response.json({ ppsbuka: [row] });
  } });
  assert.equal(result.shelters.length, 1); assert.equal(result.regions[0].state, 'SEL');
});
