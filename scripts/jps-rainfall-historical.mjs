// One-time public history retrieval only. No schedule, provider call or database write.
// node scripts/jps-rainfall-historical.mjs 2026-11-30
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = new URL('../', import.meta.url);
const endpoint = 'https://publicinfobanjir.water.gov.my/wp-content/themes/enlighten/query/getrainfalllast3dayslead.php';
const normalise = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
function validDay(day) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}
export function parseRainHistory(station, payload, day) {
  if (!validDay(day)) throw new Error('Invalid historical date');
  if (!payload?.info || ![station.name, station.mapName].filter(Boolean).some(name => normalise(name) === normalise(payload.info.name))) {
    throw new Error('Historical station identity mismatch');
  }
  if (!Array.isArray(payload.values)) throw new Error('Station history unavailable');
  const observations = [], times = new Set();
  for (const row of payload.values) {
    const match = String(row?.dt).match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!match) continue;
    const [, dd, mm, yyyy, hh, min, sec = '00'] = match;
    if (`${yyyy}-${mm}-${dd}` !== day || Number(hh) > 23 || Number(min) > 59 || Number(sec) > 59) continue;
    const observedAt = `${day}T${hh}:${min}:${sec}+08:00`;
    const value = row.chourly;
    if (!['string', 'number'].includes(typeof value) || !/^\d+(?:\.\d+)?$/.test(String(value))) continue;
    const oneHourMm = Number(value);
    if (!Number.isFinite(oneHourMm)) continue;
    if (times.has(observedAt)) throw new Error('Duplicate history timestamp');
    times.add(observedAt); observations.push({ observedAt, oneHourMm });
  }
  return observations;
}

export function peakRainSnapshot(histories, day, district, now = new Date().toISOString()) {
  if (!validDay(day)) throw new Error('Invalid historical date');
  const identities = histories.map(row => `${row.station.state}:${row.station.historyKey}`);
  if (new Set(identities).size !== identities.length) throw new Error('Duplicate station identity');
  const selectedKeys = typeof district === 'object' ? new Set(district.stationKeys) : null;
  const candidates = histories.filter(row => selectedKeys ? selectedKeys.has(`${row.station.state}:${row.station.historyKey}`)
    : district === 'all' || row.station.district === district)
    .flatMap(row => row.observations.map(value => ({ ...value, station: row.station })));
  candidates.sort((a, b) => b.oneHourMm - a.oneHourMm || a.observedAt.localeCompare(b.observedAt) ||
    `${a.station.state}:${a.station.historyKey}`.localeCompare(`${b.station.state}:${b.station.historyKey}`));
  const peak = candidates[0];
  if (!peak) throw new Error('No valid rainfall observation in the requested area/date');
  return { schemaVersion: 1, retrievedAt: now,
    historicalSnapshot: { date: day, observedAt: peak.observedAt, selection: 'peak-one-hour', area: selectedKeys ? district.label : district,
      peak: { state: peak.station.state, historyKey: peak.station.historyKey, name: peak.station.name, oneHourMm: peak.oneHourMm } },
    stations: histories.map(({ station, observations, retrievedAt, reason }) => {
      const observation = observations.find(row => row.observedAt === peak.observedAt);
      return { state: station.state, historyKey: station.historyKey, retrievedAt,
        sourceStatus: observation ? 'read' : 'unavailable', observedAt: observation?.observedAt ?? null,
        oneHourMm: observation?.oneHourMm ?? null,
        ...(!observation ? { reason: reason ?? 'No valid observation at the selected historical instant' } : {}) };
    }),
  };
}

export function areaPeakRainSnapshot(histories, day, scopes, now = new Date().toISOString()) {
  if (!scopes.length) throw new Error('An explicit area selection is required');
  const snapshots = scopes.map(scope => peakRainSnapshot(histories, day, scope, now));
  // Other stations retain readings at the last selected area's time for context.
  // The approved areas each use their own peak instant, never an invented shared time.
  const rows = new Map(snapshots.at(-1).stations.map(row => [`${row.state}:${row.historyKey}`, row]));
  for (const [index, scope] of scopes.entries()) {
    const snapshot = snapshots[index], keys = new Set(scope.stationKeys);
    for (const row of snapshot.stations) {
      const key = `${row.state}:${row.historyKey}`;
      if (keys.has(key)) rows.set(key, { ...row, historicalArea: scope.label,
        historicalPeak: row.state === snapshot.historicalSnapshot.peak.state && row.historyKey === snapshot.historicalSnapshot.peak.historyKey });
    }
  }
  return { schemaVersion: 1, retrievedAt: now,
    historicalSnapshot: { date: day, selection: 'area-peak-one-hour', areas: snapshots.map(snapshot => snapshot.historicalSnapshot) },
    stations: [...rows.values()] };
}

export async function collectRainHistories(stations, day, { fetcher = fetch, pauseMs = 250, onStation = () => {} } = {}) {
  if (!validDay(day)) throw new Error('Invalid historical date');
  const histories = [];
  for (const station of stations) {
    const retrievedAt = new Date().toISOString();
    let observations = [], reason;
    try {
      const url = new URL(endpoint); url.search = new URLSearchParams({ extra: '', station: station.historyKey });
      const response = await fetcher(url, { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error(`JPS returned HTTP ${response.status}`);
      observations = parseRainHistory(station, await response.json(), day);
    } catch (error) { reason = error.message; }
    histories.push({ station, retrievedAt, observations, ...(reason ? { reason } : {}) });
    onStation(histories.length, histories.at(-1));
    if (pauseMs) await sleep(pauseMs);
  }
  return histories;
}

async function main() {
  const day = process.argv[2];
  if (process.argv.length !== 3 || !validDay(day)) throw new Error('Use one explicit date: node scripts/jps-rainfall-historical.mjs YYYY-MM-DD');
  const stations = JSON.parse(await readFile(new URL('user-web/src/components/maps/jpsRainfallStations.json', root), 'utf8'));
  if (stations.length !== 306) throw new Error('Unexpected catalogue size');
  const folder = new URL(`ai-service/evaluation/results/jps-history-${day}/`, root); await mkdir(folder, { recursive: true });
  const histories = await collectRainHistories(stations, day, { onStation: (count, row) => {
    if (count % 25 === 0 || count === stations.length) console.log(`Read ${count}/${stations.length} public station histories; latest station ${row.station.name}: ${row.observations.length} valid date rows.`);
  } });
  await writeFile(new URL('histories.json', folder), JSON.stringify(histories));
  console.log(`Saved historical observations for ${day}. App files unchanged until a peak-selection scope is confirmed. No retries or schedule.`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(error => { console.error(error.message); process.exitCode = 1; });
