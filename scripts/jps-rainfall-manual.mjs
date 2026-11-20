// Explicit manual update only: node scripts/jps-rainfall-manual.mjs
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const endpoint = 'https://publicinfobanjir.water.gov.my/wp-content/themes/shapely/agency/searchresultrainfall.php';
const catalogueUrl = new URL('../user-web/src/components/maps/jpsRainfallStations.json', import.meta.url);
const outputUrl = new URL('../user-web/public/data/jps-rainfall.json', import.meta.url);
const text = value => value.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const normalise = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');

function observationTime(value) {
  const m = value.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return null;
  const [, day, month, year, hour, minute, second] = m;
  const stamp = `${year}-${month}-${day}T${hour}:${minute}:${second}+08:00`;
  const date = new Date(Date.parse(stamp) + 8 * 3600000);
  return Number.isFinite(date.getTime()) && date.getUTCFullYear() === Number(year) && date.getUTCMonth() + 1 === Number(month) &&
    date.getUTCDate() === Number(day) && date.getUTCHours() === Number(hour) && date.getUTCMinutes() === Number(minute) && date.getUTCSeconds() === Number(second) ? stamp : null;
}

export function parseRainfallTable(html) {
  const headers = [...html.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map(match => text(match[1]));
  if (headers[1] !== 'Station ID' || headers[2] !== 'Station' || headers[3] !== 'District' ||
      headers[4] !== 'Last Updated' || !/^Rainfall from Midnight/.test(headers[6]) || headers[7] !== 'Total 1 Hour (Now)') {
    throw new Error('Unexpected rainfall table header');
  }
  const rows = new Map();
  // The public table has malformed/missing <tr> tags; explicit numbered <td>
  // boundaries reliably delimit the thirteen documented cells in each record.
  const chunks = html.split(/(?=<td\s+data-th=['"]No['"]>)/i).slice(1);
  for (const chunk of chunks) {
    const cells = [...chunk.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(match => text(match[1]));
    if (cells.length !== 13 || !/^\d+$/.test(cells[0])) throw new Error('Unexpected rainfall table row');
    const historyKey = chunk.match(/rf-graph\/\?stationid=([^'"&]+)/)?.[1];
    if (!historyKey) throw new Error('Missing public station history key');
    if (rows.has(historyKey)) throw new Error('Duplicate public station history key');
    const oneHourMm = /^\d+(?:\.\d+)?$/.test(cells[12]) && Number.isFinite(Number(cells[12])) ? Number(cells[12]) : null;
    rows.set(historyKey, { historyKey, gaugeId: cells[1] || null, name: cells[2], district: cells[3],
      observedAt: observationTime(cells[4]), oneHourMm });
  }
  if (!rows.size) throw new Error('Rainfall table is empty');
  return rows;
}

export async function collectRainfall(stations, { fetcher = fetch, now = Date.now } = {}) {
  const readings = [];
  for (const state of [...new Set(stations.map(station => station.state))]) {
    const retrievedAt = new Date(now()).toISOString();
    let table;
    let reason;
    try {
      if (!['SEL', 'WLH'].includes(state)) throw new Error('Unapproved rainfall region');
      const url = new URL(endpoint);
      url.search = new URLSearchParams({ state, district: 'ALL', station: 'ALL', loginStatus: '0', language: '1' });
      const response = await fetcher(url, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`JPS returned HTTP ${response.status}`);
      table = parseRainfallTable(await response.text());
    } catch (error) { reason = error.message; }
    for (const station of stations.filter(station => station.state === state)) {
      const row = table?.get(station.historyKey);
      const validIdentity = row && row.district === station.district &&
        [station.name, station.mapName].filter(Boolean).map(normalise).includes(normalise(row.name));
      const observedAt = validIdentity && row.observedAt && Date.parse(row.observedAt) <= now() ? row.observedAt : null;
      readings.push({ state, historyKey: station.historyKey, retrievedAt,
        sourceStatus: validIdentity && observedAt ? 'read' : 'unavailable',
        observedAt, oneHourMm: observedAt ? row.oneHourMm : null,
        ...(!validIdentity || !observedAt ? { reason: reason ?? 'Station identity or observation timestamp unavailable' } : {}) });
    }
  }
  return { schemaVersion: 1, retrievedAt: new Date(now()).toISOString(), stations: readings };
}

async function main() {
  if (process.argv.length > 2) throw new Error('Run once with no arguments: node scripts/jps-rainfall-manual.mjs');
  const stations = JSON.parse(await readFile(catalogueUrl, 'utf8'));
  if (stations.length !== 306 || new Set(stations.map(row => `${row.state}:${row.historyKey}`)).size !== 306) throw new Error('Rainfall catalogue invalid');
  const result = await collectRainfall(stations);
  const output = fileURLToPath(outputUrl);
  await mkdir(dirname(output), { recursive: true });
  const temporary = `${output}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  await rename(temporary, output);
  for (const state of ['SEL', 'WLH']) {
    const rows = result.stations.filter(row => row.state === state);
    console.log(`${state}: ${rows.length} entries, ${rows.filter(row => row.oneHourMm !== null).length} reported one-hour values, ${rows.filter(row => row.oneHourMm === null).length} unavailable.`);
  }
  console.log(`Saved ${result.stations.length} rainfall entries. Manual update only; no schedule or database writes.`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
