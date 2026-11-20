// Explicit one-off public JKM update: node scripts/jkm-shelters-manual.mjs
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = 'https://infobencanajkmv2.jkm.gov.my/';
const outputUrl = new URL('../user-web/public/data/jkm-shelters.json', import.meta.url);
const approvedRegions = [{ state: 'SEL', code: '10', name: 'Selangor' }, { state: 'WLH', code: '14', name: 'Kuala Lumpur' }];
const normalise = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
const clean = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\\+(['"])/g, '$1').replace(/\s+/g, ' ').trim();
const count = value => /^(?:0|[1-9]\d*)$/.test(String(value)) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
const percent = value => /^\d+(?:\.\d+)?%$/.test(clean(value)) && Number.isFinite(Number(clean(value).slice(0, -1))) ? Number(clean(value).slice(0, -1)) : null;

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*(['"])(.*?)\2/g)].map(match => [match[1], match[3]]));
}
function sourceTime(html) {
  const match = html.match(/Dikemaskini pada\s+(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4}),\s+(\d{1,2}):(\d{2})\s+(AM|PM)/);
  if (!match) return null;
  const [, day, month, year, hour, minute, period] = match;
  const monthIndex = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(month);
  if (monthIndex < 0 || Number(hour) < 1 || Number(hour) > 12 || Number(minute) > 59) return null;
  const hour24 = Number(hour) % 12 + (period === 'PM' ? 12 : 0);
  const stamp = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${day.padStart(2, '0')}T${String(hour24).padStart(2, '0')}:${minute}:00+08:00`;
  const parsed = new Date(Date.parse(stamp) + 8 * 3600000);
  return parsed.getUTCFullYear() === Number(year) && parsed.getUTCMonth() === monthIndex && parsed.getUTCDate() === Number(day) ? stamp : null;
}

export function parseDashboard(html, region) {
  const tags = [...html.matchAll(/<(?:table|div)\b[^>]*>/g)].map(match => attributes(match[0]));
  const table = tags.find(tag => tag.class?.split(/\s+/).includes('table-senarai-pps'));
  const map = tags.find(tag => tag.id === 'mapBuka');
  if (!table || !map || table['data-bs-a'] !== region.code || map['data-bs-negeri'] !== region.code) throw new Error('Unexpected JKM dashboard region');
  const b = table['data-bs-b'];
  if (b !== map['data-bs-bencana'] || !['', '1'].includes(b)) throw new Error('JKM dashboard is not the flood filter');
  const totalMatch = html.match(/PPS BUKA<\/h6>\s*<h5[^>]*>\s*(\d+)\s*<\/h5>/i);
  if (!totalMatch) throw new Error('JKM active PPS count is unavailable');
  const seasonmainId = table['data-bs-seasonmain-id'];
  const seasonnegeriId = table['data-bs-seasonnegeri-id'];
  if (!/^\d+$/.test(seasonmainId ?? '') || !/^(?:\d+|baru)$/.test(seasonnegeriId ?? '')) throw new Error('JKM season parameters are unavailable');
  return { b, seasonmainId, seasonnegeriId, activeCount: Number(totalMatch[1]), sourceUpdatedAt: sourceTime(html) };
}

export function joinShelters(region, page, mapPayload, tablePayload) {
  const emptyMap = Array.isArray(mapPayload) && mapPayload.length === 0;
  if (page.activeCount === 0 && (emptyMap || (Array.isArray(mapPayload?.points) && mapPayload.points.length === 0)) &&
      (tablePayload === null || Array.isArray(tablePayload?.ppsbuka) && tablePayload.ppsbuka.length === 0)) return [];
  if (!Array.isArray(mapPayload?.points)) throw new Error('Unexpected JKM map response');
  if (!Array.isArray(tablePayload?.ppsbuka)) throw new Error('Unexpected JKM table response');
  const rows = new Map();
  for (const row of tablePayload.ppsbuka) {
    const id = String(row?.id ?? '');
    if (!/^\d+$/.test(id) || rows.has(id)) throw new Error('Duplicate or invalid JKM PPS table identity');
    rows.set(id, row);
  }
  const ids = new Set();
  const shelters = [];
  for (const point of mapPayload.points) {
    if (normalise(point?.bencana) !== 'banjir') continue;
    const id = String(point.id ?? '');
    if (!/^\d+$/.test(id) || ids.has(id)) throw new Error('Duplicate or invalid JKM map identity');
    ids.add(id);
    const row = rows.get(id);
    if (!row || !clean(row.nama) || !clean(point.name) || !clean(row.daerah) || !clean(point.daerah) ||
        normalise(point.negeri) !== normalise(region.name) || normalise(row.negeri) !== normalise(region.name) ||
        (row.idnegeri !== undefined && String(row.idnegeri) !== region.code) ||
        normalise(point.name) !== normalise(row.nama) || normalise(point.daerah) !== normalise(row.daerah)) throw new Error(`JKM PPS identity mismatch: ${id}`);
    const lat = typeof point.latti === 'number' ? point.latti : Number(point.latti);
    const lng = typeof point.longi === 'number' ? point.longi : Number(point.longi);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 1 || lat > 8 || lng < 99 || lng > 120) throw new Error(`Invalid JKM shelter coordinate: ${id}`);
    shelters.push({ id, state: region.state, name: clean(row.nama), district: clean(row.daerah), mukim: clean(row.mukim ?? row.zon ?? point.mukim),
      lat, lng, people: count(row.mangsa), families: count(row.keluarga), occupancyPercent: percent(row.kapasiti),
      openedLabel: clean(row.buka) || null, sourceUpdatedAt: page.sourceUpdatedAt,
      sourceUrl: `${base}landing/index.php?a=${region.code}&b=1`, disaster: 'Banjir', active: true });
  }
  if (shelters.length !== page.activeCount || rows.size !== page.activeCount) throw new Error('JKM active PPS map/table/count do not match');
  return shelters;
}

export async function collectShelters({ fetcher = fetch, now = Date.now, regions = approvedRegions } = {}) {
  const shelters = [];
  const regionalSources = [];
  async function request(url, json = true) {
    const response = await fetcher(new URL(url), { signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error(`JKM returned HTTP ${response.status}`);
    return json ? response.json() : response.text();
  }
  for (const region of regions) {
    if (!approvedRegions.some(approved => approved.state === region.state && approved.code === region.code)) throw new Error('Unapproved JKM region');
    const sourceUrl = `${base}landing/index.php?a=${region.code}&b=1`;
    const config = parseDashboard(await request(sourceUrl, false), region);
    if (config.activeCount > 0 && (!config.sourceUpdatedAt || Date.parse(config.sourceUpdatedAt) > now() + 5 * 60000)) throw new Error('JKM source update time is unavailable or in the future');
    const mapUrl = new URL('api/pusat-buka.php', base);
    mapUrl.search = new URLSearchParams({ a: region.code, b: config.b });
    const tableUrl = new URL('api/data-dashboard-table-pps.php', base);
    tableUrl.search = new URLSearchParams({ a: region.code, b: config.b, seasonmain_id: config.seasonmainId, seasonnegeri_id: config.seasonnegeriId });
    const [mapPayload, tablePayload] = await Promise.all([request(mapUrl), request(tableUrl)]);
    shelters.push(...joinShelters(region, config, mapPayload, tablePayload));
    regionalSources.push({ state: region.state, sourceUrl, sourceUpdatedAt: config.sourceUpdatedAt });
  }
  return { schemaVersion: 1, retrievedAt: new Date(now()).toISOString(), regions: regionalSources, shelters };
}

export async function updateShelterFile(output, options) {
  // Any regional failure throws before writing, preserving the complete last
  // verified collection instead of silently treating a source outage as zero PPS.
  const result = await collectShelters(options);
  await mkdir(dirname(output), { recursive: true });
  const temporary = `${output}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  await rename(temporary, output);
  return result;
}
async function main() {
  if (process.argv.length > 2) throw new Error('Run once without arguments: node scripts/jkm-shelters-manual.mjs');
  const result = await updateShelterFile(fileURLToPath(outputUrl));
  for (const region of result.regions) console.log(`${region.state}: ${result.shelters.filter(shelter => shelter.state === region.state).length} active flood PPS; JKM updated ${region.sourceUpdatedAt ?? 'Unavailable'}`);
  console.log(`Saved ${result.shelters.length} public flood shelters. Manual only; no schedule, database writes, or deployment.`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(`Update failed; last successful file preserved. ${error.message}`); process.exitCode = 1; });
}
