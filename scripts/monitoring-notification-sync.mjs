// Server-only, opt-in bridge for explicit measured-source refreshes.
// This module never reads env files, schedules retrieval, or sends notifications.
const MAX_AGE_MS = 30 * 60_000;
const MAX_ROWS = 400;
const isoInstant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;
const finite = value => typeof value === 'number' && Number.isFinite(value);

export function buildMonitoringReadings({ waterStations, rainStations, snapshots, now = Date.now }) {
  const readings = [];
  const clock = now();
  for (const kind of ['water', 'rain']) {
    const snapshot = snapshots?.[kind];
    if (snapshot == null) continue;
    if (snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.stations) || snapshot.stations.length > MAX_ROWS) throw Error('Invalid monitoring snapshot');
    const stations = kind === 'water' ? waterStations : rainStations;
    const key = row => kind === 'water' ? row?.historyKey : `${row?.state}:${row?.historyKey}`;
    const catalogue = new Map(stations.map(station => [key(station), station]));
    const seen = new Set();
    for (const row of snapshot.stations) {
      const station = catalogue.get(key(row));
      if (!station || seen.has(key(row)) || (kind === 'water' && row.gaugeId !== station.gaugeId)) throw Error('Monitoring station identity mismatch');
      seen.add(key(row));
      const value = kind === 'water' ? row.levelM : row.oneHourMm;
      const observed = typeof row.observedAt === 'string' && isoInstant.test(row.observedAt) ? Date.parse(row.observedAt) : NaN;
      if (row.sourceStatus !== 'read' || row.historicalPeak || row.historicalArea || row.sample || row.isSample || !finite(value) || value === -9999 ||
          (kind === 'rain' && value < 0) || !Number.isFinite(observed) || observed > clock || observed <= clock - MAX_AGE_MS) continue;
      if (!finite(station.lat) || !finite(station.lng) || Math.abs(station.lat) > 90 || Math.abs(station.lng) > 180 || typeof station.name !== 'string') throw Error('Invalid trusted station catalogue');
      let thresholds;
      if (kind === 'water') {
        const { alertM, warningM, dangerM } = row.thresholds ?? {};
        if (![alertM, warningM, dangerM].every(finite) || !(alertM < warningM && warningM < dangerM)) continue;
        thresholds = { alertM, warningM, dangerM };
      }
      readings.push({ stationId: kind === 'water' ? `jps-${station.historyKey}` : `jps-rain-${station.state}-${station.historyKey}`,
        kind: kind === 'water' ? 'water' : 'rainfall', stationName: station.name, lat: station.lat, lng: station.lng,
        value, observedAt: row.observedAt, ...(thresholds ? { thresholds } : {}) });
    }
  }
  if (readings.length > MAX_ROWS) throw Error('Too many monitoring readings');
  return readings;
}

export function createMonitoringNotificationSync({ env = process.env, waterStations, rainStations, now = Date.now, fetcher = fetch, timeoutMs = 8_000 }) {
  // Only exact explicit activation enables network use. No VITE variable is read.
  const enabled = env.MONITORING_NOTIFICATION_SYNC_ENABLED === 'true';
  let rpcUrl;
  try {
    const base = new URL(env.SUPABASE_URL);
    if (base.protocol === 'https:' && !base.username && !base.password && !base.search && !base.hash && base.pathname === '/') {
      rpcUrl = new URL('/rest/v1/rpc/ingest_monitoring_snapshot', base).href;
    }
  } catch { /* Invalid configuration is reported without disclosing credentials. */ }
  const secret = env.SUPABASE_SERVICE_ROLE_KEY;
  return async function sync({ snapshotId, snapshots }) {
    if (!enabled) return { status: 'disabled' };
    if (!rpcUrl || typeof secret !== 'string' || !secret.trim()) return { status: 'unavailable' };
    try {
      if (typeof snapshotId !== 'string' || !snapshotId.trim() || snapshotId.length > 200 || snapshotId !== snapshotId.trim()) return { status: 'failed' };
      const readings = buildMonitoringReadings({ waterStations, rainStations, snapshots, now });
      if (!readings.length) return { status: 'empty' };
      const response = await fetcher(rpcUrl, { method: 'POST', signal: AbortSignal.timeout(timeoutMs),
        headers: { 'Content-Type': 'application/json', apikey: secret, Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ p_snapshot_id: snapshotId, p_readings: readings }) });
      if (!response.ok || Number(response.headers.get('content-length')) > 8192) return { status: 'failed' };
      const text = await response.text();
      if (text.length > 8192) return { status: 'failed' };
      const result = JSON.parse(text);
      if (result?.snapshotId !== snapshotId || ![result.accepted, result.ignored, result.notifications].every(n => Number.isSafeInteger(n) && n >= 0) ||
          result.accepted + result.ignored !== readings.length) return { status: 'failed' };
      return { status: 'synced', accepted: result.accepted, ignored: result.ignored, eventsCreated: result.notifications };
    } catch { return { status: 'failed' }; }
  };
}
