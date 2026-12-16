// Explicit manual update only: node scripts/jps-selangor-manual.mjs
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const endpoint = 'https://publicinfobanjir.water.gov.my/wp-content/themes/enlighten/query/getwaterlevellast7dayslead.php';
const catalogueUrl = new URL('../user-web/src/components/maps/selangorJpsStations.json', import.meta.url);
const outputUrl = new URL('../user-web/public/data/jps-water-levels.json', import.meta.url);
const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');

function numeric(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (!/^-?\d+(?:\.\d+)?$/.test(String(value))) return null;
  const number = Number(value);
  return Number.isFinite(number) && number !== -9999 ? number : null;
}

function observationTime(value) {
  const match = typeof value === 'string' && value.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const [, day, month, year, hour, minute, seconds = '00'] = match;
  const timestamp = `${year}-${month}-${day}T${hour}:${minute}:${seconds}+08:00`;
  const parsed = Date.parse(timestamp);
  const local = new Date(parsed + 8 * 60 * 60 * 1000);
  // Date.parse normalises invalid dates such as 31 February; reject those.
  if (!Number.isFinite(parsed) || local.getUTCFullYear() !== Number(year) ||
      local.getUTCMonth() + 1 !== Number(month) || local.getUTCDate() !== Number(day) ||
      local.getUTCHours() !== Number(hour) || local.getUTCMinutes() !== Number(minute) ||
      local.getUTCSeconds() !== Number(seconds)) return null;
  return timestamp;
}

export function parseStationHistory(station, payload, now) {
  const aliases = station.historyKey === '25942' ? ['Sg. Selangor di Jeti Teluk Penyamun'] : [];
  const accepted = [station.name, ...aliases].map(normalize);
  if (typeof payload?.info?.name !== 'string' || !accepted.includes(normalize(payload.info.name))) {
    throw new Error('JPS station identity did not match the verified catalogue');
  }
  if (!Array.isArray(payload.values)) throw new Error('JPS history values are unavailable');
  // JPS preallocates history slots with -9999. Select the newest actual
  // measurement, retaining its own timestamp rather than the placeholder time.
  const observations = payload.values.map(row => ({ observedAt: observationTime(row?.dt), levelM: numeric(row?.clean) }))
    .filter(row => row.observedAt && Date.parse(row.observedAt) <= now)
    .sort((a, b) => Date.parse(b.observedAt) - Date.parse(a.observedAt));
  if (!observations.length) throw new Error('No valid observation timestamp');
  const alertM = numeric(payload.info.alert);
  const warningM = numeric(payload.info.warning);
  const dangerM = numeric(payload.info.danger);
  const thresholds = alertM !== null && warningM !== null && dangerM !== null && alertM < warningM && warningM < dangerM
    ? { alertM, warningM, dangerM } : null;
  return { ...(observations.find(row => row.levelM !== null) ?? observations[0]), thresholds };
}

export async function collectStations(stations, { fetcher = fetch, now = Date.now, pauseMs = 250, onStation = () => {} } = {}) {
  const readings = [];
  for (const station of stations) {
    const retrievedAt = new Date(now()).toISOString();
    let row;
    try {
      const url = new URL(endpoint);
      url.search = new URLSearchParams({ extra: '', station: station.historyKey });
      const response = await fetcher(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`JPS returned HTTP ${response.status}`);
      row = { gaugeId: station.gaugeId, historyKey: station.historyKey, retrievedAt, sourceStatus: 'read',
        ...parseStationHistory(station, await response.json(), now()) };
    } catch (error) {
      row = { gaugeId: station.gaugeId, historyKey: station.historyKey, retrievedAt, sourceStatus: 'unavailable',
        observedAt: null, levelM: null, thresholds: null, reason: error.message };
    }
    readings.push(row);
    onStation(row, station);
    if (pauseMs > 0) await sleep(pauseMs);
  }
  return { schemaVersion: 1, retrievedAt: new Date(now()).toISOString(), stations: readings };
}

async function main() {
  if (process.argv.length > 2) throw new Error('No arguments supported. Run once from the repository root: node scripts/jps-selangor-manual.mjs');
  const catalogue = JSON.parse(await readFile(catalogueUrl, 'utf8'));
  if (catalogue.length !== 68 || new Set(catalogue.map(station => station.historyKey)).size !== 68) throw new Error('Verified catalogue is invalid');
  const result = await collectStations(catalogue, { onStation: (row, station) => {
    console.log(`${station.district} | ${station.name} | ${row.observedAt ?? 'Unavailable'} | ${row.levelM ?? 'Unavailable'} m${row.reason ? ` | ${row.reason}` : ''}`);
  } });
  const output = fileURLToPath(outputUrl);
  await mkdir(dirname(output), { recursive: true });
  const temporary = `${output}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  await rename(temporary, output);
  const read = result.stations.filter(row => row.sourceStatus === 'read').length;
  const measured = result.stations.filter(row => row.levelM !== null).length;
  console.log(`Saved all ${result.stations.length} stations: ${read} histories read, ${measured} latest valid cleaned readings, ${result.stations.length - measured} unavailable. No schedule or database writes.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
