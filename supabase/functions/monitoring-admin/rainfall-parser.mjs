// Filesystem-free parser from scripts/jps-rainfall-manual.mjs; contract parity tests prevent drift.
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
