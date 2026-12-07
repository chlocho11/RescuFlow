// Filesystem-free parser from scripts/jps-selangor-manual.mjs; contract parity tests prevent drift.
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
