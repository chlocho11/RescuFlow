// Owner-authorised copy and verification only. Never deletes Firebase data and
// refuses to overwrite a differing Supabase profile. No private record is logged.
const path = require('node:path'); const { createHash } = require('node:crypto'); const { isDeepStrictEqual } = require('node:util');
const cloud = require('./cloud.cjs');
const cli = require(path.join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/auth.js'));
if (process.argv[2] !== '--confirm-rescuflow') throw new Error('Explicit project confirmation required');
let token;
async function google(url, raw = false) {
  if (!token) { const account = cli.getGlobalDefaultAccount(); token = (await cli.getAccessToken(account.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform'])).access_token; }
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Source read failed (${response.status})`);
  return raw ? { bytes: Buffer.from(await response.arrayBuffer()), mime: response.headers.get('content-type')?.split(';')[0] } : response.json();
}
function decode(value) {
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if ('mapValue' in value) return Object.fromEntries(Object.entries(value.mapValue.fields || {}).map(([key, item]) => [key, decode(item)]));
  throw new Error('Unrecognised source field type; migration stopped');
}
async function documents(collection) {
  const docs = []; let pageToken;
  do {
    const url = new URL(`https://firestore.googleapis.com/v1/projects/rescuflow/databases/(default)/documents/${collection}`); url.searchParams.set('pageSize', '100');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const result = await google(url);
    for (const doc of result.documents || []) docs.push({ id: doc.name.split('/').at(-1), data: Object.fromEntries(Object.entries(doc.fields).map(([key, value]) => [key, decode(value)])) });
    pageToken = result.nextPageToken;
  } while (pageToken);
  return docs;
}
function profileOf(uid, data, volunteer) {
  if (data.uid !== uid || data.schemaVersion !== 1 || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error('Source identity/schema mismatch');
  const profile = { uid, schemaVersion: 1, phoneVerified: data.phoneVerified };
  for (const field of ['fullName', 'phone', 'icNumber', ...(volunteer ? ['contactEmail', 'organisation', 'reviewReason', 'volunteerId'] : ['email'])]) {
    if (data[field] !== undefined) { if (typeof data[field] !== 'string') throw new Error('Source profile type mismatch'); profile[field] = data[field]; }
  }
  for (const required of ['fullName', 'phone', 'icNumber']) if (!profile[required]) throw new Error('Source profile is incomplete');
  if (typeof profile.phoneVerified !== 'boolean') throw new Error('Source contact verification missing');
  return profile;
}
function hash(bytes) { return createHash('sha256').update(bytes).digest('hex'); }
function timestamp(value) { if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) throw new Error('Source timestamp missing'); return new Date(value).toISOString(); }
function checkFile(bytes, mime) {
  const signatures = { 'application/pdf': [37,80,68,70,45], 'image/jpeg': [255,216,255], 'image/png': [137,80,78,71,13,10,26,10] };
  if (!bytes.length || bytes.length > 5242880 || !signatures[mime]?.every((value, index) => bytes[index] === value)) throw new Error('Source document failed constraints');
}
async function save(table, uid, row) {
  const existing = await cloud.request(`/rest/v1/${table}?uid=eq.${uid}&select=*`);
  if (existing.length) {
    for (const [key, value] of Object.entries(row)) {
      const same = key.endsWith('_at') ? Date.parse(existing[0][key]) === Date.parse(value) : isDeepStrictEqual(existing[0][key], value);
      if (!same) throw new Error('Existing target differs; refusing to overwrite registration');
    }
  } else await cloud.request(`/rest/v1/${table}`, { method: 'POST', body: row });
  const copied = (await cloud.request(`/rest/v1/${table}?uid=eq.${uid}&select=*`))[0];
  if (!isDeepStrictEqual(copied.profile, row.profile)) throw new Error('Copied profile verification failed');
}
async function main() {
  let citizens = 0, volunteers = 0, files = 0, bytes = 0;
  for (const { id: uid, data } of await documents('citizenProfiles')) {
    await save('citizen_profiles', uid, { uid, profile: profileOf(uid, data, false), created_at: timestamp(data.createdAt), updated_at: timestamp(data.updatedAt) }); citizens++;
  }
  for (const { id: uid, data } of await documents('volunteerApplications')) {
    const profile = profileOf(uid, data, true), rawAttempt = data.attemptId;
    if (typeof rawAttempt !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(rawAttempt) || typeof data.status !== 'string') throw new Error('Source application reference/status invalid');
    const attempt = rawAttempt.toLowerCase();
    const document_paths = {};
    for (const kind of ['identity', 'certificate']) {
      const source = data.documentPaths?.[kind];
      if (source !== `submittedVolunteerDocuments/${uid}/${rawAttempt}/${kind}`) throw new Error('Unexpected source document ownership path');
      const file = await google(`https://storage.googleapis.com/storage/v1/b/rescuflow.firebasestorage.app/o/${encodeURIComponent(source)}?alt=media`, true); checkFile(file.bytes, file.mime);
      const target = `${uid}/${attempt}/${kind}`, route = `/storage/v1/object/registration-submitted/${target}`;
      const listed = await cloud.request('/storage/v1/object/list/registration-submitted', { method: 'POST', body: { prefix: `${uid}/${attempt}/`, search: kind } });
      if (!listed.some(item => item.name === kind)) await cloud.request(route, { method: 'POST', body: file.bytes, raw: true, headers: { 'Content-Type': file.mime, 'x-upsert': 'false' } });
      const copied = await cloud.request(route, { raw: true });
      if (hash(copied) !== hash(file.bytes)) throw new Error('Copied document checksum mismatch');
      document_paths[kind] = target; files++; bytes += copied.length;
    }
    await save('volunteer_applications', uid, { uid, profile, status: data.status, attempt_id: attempt, document_paths, submitted_at: timestamp(data.submittedAt), updated_at: timestamp(data.updatedAt) }); volunteers++;
  }
  console.log(`Verified migration: ${citizens} Citizen profiles, ${volunteers} Volunteer applications, ${files} private files (${bytes} bytes). Firebase originals unchanged.`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
