// Explicit user refresh only. This is a local Vite capability, not a recurring
// collection job or a production data API. Existing source parsers validate JPS.
import { readFile, writeFile, rename, unlink, mkdir, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { collectStations } from './jps-selangor-manual.mjs';
import { collectRainfall } from './jps-rainfall-manual.mjs';
import { createMonitoringNotificationSync } from './monitoring-notification-sync.mjs';

const files = {
  water: new URL('../user-web/public/data/jps-water-levels.json', import.meta.url),
  rain: new URL('../user-web/public/data/jps-rainfall.json', import.meta.url),
};
// Outside Vite's watched public directory: publishing must not reload the page
// while the user is waiting for their refresh request to finish.
const latestDirectory = new URL('./.monitoring-snapshots/', import.meta.url);
const stationKey = (kind, row) => kind === 'rain' ? `${row.state}:${row.historyKey}` : row.historyKey;
const valueKey = kind => kind === 'water' ? 'levelM' : 'oneHourMm';
function numericReading(kind, row, now) {
  const value = row?.[valueKey(kind)];
  const time = Date.parse(row?.observedAt);
  return row?.sourceStatus === 'read' && typeof value === 'number' && Number.isFinite(value) &&
    value !== -9999 && (kind !== 'rain' || value >= 0) && Number.isFinite(time) && time <= now;
}
function checkedRows(kind, value, catalogue) {
  if (value?.schemaVersion !== 1 || !Array.isArray(value.stations)) throw Error('Invalid station snapshot');
  const allowed = new Set(catalogue.map(row => stationKey(kind, row)));
  const seen = new Set();
  if (value.stations.length !== catalogue.length) throw Error('Incomplete station snapshot');
  for (const row of value.stations) {
    const key = stationKey(kind, row);
    if (!allowed.has(key) || seen.has(key)) throw Error('Station identity mismatch');
    seen.add(key);
  }
  return value.stations;
}

// Immutable generations avoid replacing a Windows file held open by another
// process. Only completed atomic publications are eligible for reads; original
// snapshots remain untouched and provide the fallback after a missing directory.
export function createSnapshotStorage({ directory = latestDirectory, baseFiles = files, waterStations, rainStations, now = Date.now }) {
  let generation = 0;
  const path = filename => directory instanceof URL ? new URL(filename, directory) : join(directory, filename);
  const catalogue = kind => kind === 'water' ? waterStations : rainStations;
  const validate = (kind, snapshot) => {
    if (!['water', 'rain'].includes(kind)) throw Error('Unknown snapshot');
    checkedRows(kind, snapshot, catalogue(kind));
    return snapshot;
  };
  return {
    async readSnapshot(kind) {
      if (!['water', 'rain'].includes(kind)) throw Error('Unknown snapshot');
      const names = await readdir(directory).catch(error => {
        if (error.code === 'ENOENT') return [];
        throw error;
      });
      const pattern = new RegExp(`^${kind}-\\d{13}-[0-9a-f-]{36}\\.json$`);
      for (const filename of names.filter(name => pattern.test(name)).sort().reverse()) {
        try { return validate(kind, JSON.parse(await readFile(path(filename), 'utf8'))); }
        catch { /* An invalid generation cannot hide the previous valid one. */ }
      }
      return validate(kind, JSON.parse(await readFile(baseFiles[kind], 'utf8')));
    },
    async writeSnapshot(kind, snapshot) {
      validate(kind, snapshot);
      await mkdir(directory, { recursive: true });
      generation = Math.max(now(), generation + 1);
      const filename = `${kind}-${String(generation).padStart(13, '0')}-${randomUUID()}.json`;
      const temporary = path(`${filename}.tmp`);
      try {
        await writeFile(temporary, `${JSON.stringify(snapshot, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
        await rename(temporary, path(filename));
      } finally {
        await unlink(temporary).catch(() => {});
      }
    },
  };
}

export function createMonitoringRefresh({ waterStations, rainStations, readSnapshot, writeSnapshot,
  waterCollector = collectStations, rainCollector = collectRainfall, notificationSync,
  now = Date.now, cooldownMs = 15 * 60_000, fetcher = fetch, requestBudgetMs = 60_000 }) {
  let inFlight, lastAttempt = null, lastResult;
  return function refresh() {
    if (inFlight) return inFlight;
    if (lastAttempt !== null && now() - lastAttempt < cooldownMs) return Promise.resolve(lastResult);
    lastAttempt = now();
    inFlight = (async () => {
      const checkedAt = new Date(now()).toISOString();
      const deadline = AbortSignal.timeout(requestBudgetMs);
      const boundedFetch = (url, options = {}) => {
        deadline.throwIfAborted();
        return fetcher(url, { ...options, signal: options.signal ? AbortSignal.any([deadline, options.signal]) : deadline });
      };
      const collected = await Promise.allSettled([
        Promise.resolve().then(() => waterCollector(waterStations, { now, fetcher: boundedFetch })),
        Promise.resolve().then(() => rainCollector(rainStations, { now, fetcher: boundedFetch })),
      ]);
      const outcomes = await Promise.all(['water', 'rain'].map(async (kind, index) => {
        try {
          const result = collected[index];
          if (result.status !== 'fulfilled') return { written: false, incomplete: true };
          const catalogue = kind === 'water' ? waterStations : rainStations;
          const rows = checkedRows(kind, result.value, catalogue);
          const previous = await readSnapshot(kind).catch(() => null);
          const saved = new Map((previous?.stations ?? []).map(row => [stationKey(kind, row), row]));
          let usable = 0, incomplete = false;
          const merged = rows.map(row => {
            const old = saved.get(stationKey(kind, row));
            if (numericReading(kind, row, now())) {
              if (numericReading(kind, old, now()) && Date.parse(old.observedAt) > Date.parse(row.observedAt)) {
                incomplete = true;
                return old;
              }
              usable++;
              // A new measurement is not the formerly selected historical peak.
              const { historicalPeak: _peak, historicalArea: _area, ...current } = row;
              return current;
            }
            incomplete = true;
            return numericReading(kind, old, now()) ? old : row;
          });
          if (!usable) return { written: false, incomplete: true };
          await writeSnapshot(kind, { schemaVersion: 1, retrievedAt: checkedAt, stations: merged });
          return { written: true, incomplete, source: result.value };
        } catch {
          // Neither provider details nor filesystem paths are exposed to clients.
          return { written: false, incomplete: true };
        }
      }));
      const ok = outcomes.some(result => result.written);
      const partial = ok && outcomes.some(result => result.incomplete);
      let syncStatus = { status: 'disabled' };
      if (notificationSync && ok) {
        const snapshots = Object.fromEntries(outcomes.flatMap((outcome, index) => outcome.written ? [[['water', 'rain'][index], outcome.source]] : []));
        try { syncStatus = await notificationSync({ snapshotId: randomUUID(), snapshots }); }
        catch { syncStatus = { status: 'failed' }; }
      }
      lastResult = { ok, partial, checkedAt, notificationSync: syncStatus,
        ...(!ok ? { message: 'Could not refresh readings. Previous readings have been kept.' }
          : partial ? { message: 'Readings refreshed. Some stations are unavailable; their previous readings have been kept.' } : {}) };
      return lastResult;
    })().catch(() => {
      lastResult = { ok: false, partial: false, checkedAt: new Date().toISOString(), message: 'Readings could not be refreshed. Previous readings have been kept.' };
      return lastResult;
    }).finally(() => { inFlight = undefined; });
    return inFlight;
  };
}

async function localRefreshService() {
  const [waterStations, rainStations] = await Promise.all([
    readFile(new URL('../user-web/src/components/maps/selangorJpsStations.json', import.meta.url), 'utf8').then(JSON.parse),
    readFile(new URL('../user-web/src/components/maps/jpsRainfallStations.json', import.meta.url), 'utf8').then(JSON.parse),
  ]);
  if (waterStations.length !== 68 || new Set(waterStations.map(row => stationKey('water', row))).size !== 68 ||
      rainStations.length !== 306 || new Set(rainStations.map(row => stationKey('rain', row))).size !== 306) {
    throw Error('Verified station catalogues unavailable');
  }
  const storage = createSnapshotStorage({ waterStations, rainStations });
  const notificationSync = createMonitoringNotificationSync({ waterStations, rainStations, env: process.env });
  return { refresh: createMonitoringRefresh({ waterStations, rainStations, ...storage, notificationSync }), readSnapshot: storage.readSnapshot };
}

export function monitoringRefreshPlugin({ refresh, readSnapshot } = {}) {
  let service;
  return {
    name: 'rescuflow-manual-monitoring-refresh',
    async generateBundle() {
      // Build publishes the same validated selection as local reads. It does not
      // collect from JPS; production refresh still requires a deployed endpoint.
      service ??= refresh || readSnapshot ? Promise.resolve({ refresh, readSnapshot }) : localRefreshService();
      const storage = await service;
      for (const kind of ['water', 'rain']) {
        try {
          const snapshot = await storage.readSnapshot(kind);
          this.emitFile({ type: 'asset', fileName: `data/jps-${kind === 'water' ? 'water-levels' : 'rainfall'}.json`,
            source: `${JSON.stringify(snapshot, null, 2)}\n` });
        } catch {
          this.warn(`Latest ${kind} readings unavailable; retaining the existing public snapshot.`);
        }
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0];
        const kind = pathname === '/data/jps-water-levels.json' ? 'water' : pathname === '/data/jps-rainfall.json' ? 'rain' : null;
        if (pathname !== '/api/monitoring/refresh' && !kind) return next();
        const send = (status, data) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(data));
        };
        let origin;
        try {
          const host = new URL(`http://${req.headers.host}`);
          if (!['localhost', '127.0.0.1', '[::1]'].includes(host.hostname)) return send(403, { ok: false });
          origin = req.headers.origin && new URL(req.headers.origin);
          if (origin && (origin.host !== host.host || !['http:', 'https:'].includes(origin.protocol))) return send(403, { ok: false });
        } catch { return send(403, { ok: false }); }
        if (kind) {
          if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return send(405, { ok: false }); }
          try {
            service ??= refresh || readSnapshot ? Promise.resolve({ refresh, readSnapshot }) : localRefreshService();
            return send(200, await (await service).readSnapshot(kind));
          } catch { return send(503, { ok: false, message: 'Station readings unavailable.' }); }
        }
        if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(405, { ok: false }); }
        if (req.headers['content-length'] && Number(req.headers['content-length']) > 1024) return send(413, { ok: false });
        if (req.headers['transfer-encoding']) return send(413, { ok: false });
        if (Number(req.headers['content-length'] || 0) > 0 && !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return send(415, { ok: false });
        try {
          service ??= refresh || readSnapshot ? Promise.resolve({ refresh, readSnapshot }) : localRefreshService();
          const result = await (await service).refresh();
          return send(result.ok ? 200 : 503, result);
        } catch {
          return send(503, { ok: false, partial: false, checkedAt: new Date().toISOString(), message: 'Readings could not be refreshed. Try again later.' });
        }
      });
    },
  };
}
