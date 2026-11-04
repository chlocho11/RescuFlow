const assert = require('node:assert/strict'); const path = require('node:path'); const { createRequire } = require('node:module');
const deps = createRequire(path.resolve(__dirname, '../../functions/package.json'));
const frontend = createRequire(path.resolve(__dirname, '../../user-web/package.json'));
const { initializeApp: initAdmin, deleteApp: deleteAdmin } = deps('firebase-admin/app'); const { getAuth: adminAuth } = deps('firebase-admin/auth');
const { initializeApp, deleteApp } = deps('firebase/app'); const { getAuth, signInWithEmailAndPassword } = deps('firebase/auth');
const { createClient } = frontend('@supabase/supabase-js');
const cloud = require('./cloud.cjs');
const cli = require(path.join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/auth.js'));
if (process.argv[2] !== '--confirm-rescuflow') throw new Error('Explicit project confirmation required');
const account = cli.getGlobalDefaultAccount();
const credential = { async getAccessToken() { const token = await cli.getAccessToken(account.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform']); return { access_token: token.access_token, expires_in: 3600 }; } };
const admin = initAdmin({ projectId: 'rescuflow', credential }, 'supabase-registration-smoke');
const publicKey = 'sb_publishable_wTGw3f7wdoVqZ9YNdI8Raw_Whqs3_z0', fixtures = [];
async function fixture() {
  const uid = `smoke-reg-${crypto.randomUUID()}`, password = `Smoke-${crypto.randomUUID()}!`, email = `${uid}@example.test`;
  await adminAuth(admin).createUser({ uid, email, password, emailVerified: true }); fixtures.push({ uid });
  const app = initializeApp({ projectId: 'rescuflow', apiKey: 'AIzaSyAd-ca8ZLqPBaig4U-KDvkumUCCI_yItn4' }, uid); fixtures.at(-1).app = app;
  const { user } = await signInWithEmailAndPassword(getAuth(app), email, password);
  const access = await fetch(`${cloud.base}/functions/v1/firebase-access`, { method: 'POST', headers: { apikey: publicKey, Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(access.status, 200, 'Access bootstrap failed'); await user.getIdToken(true);
  const client = createClient(cloud.base, publicKey, { accessToken: () => user.getIdToken() });
  return { uid, client, token: () => user.getIdToken() };
}
async function call(owner, body) {
  const response = await fetch(`${cloud.base}/functions/v1/registration`, { method: 'POST', headers: { apikey: publicKey, Authorization: `Bearer ${await owner.token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  return { status: response.status, body: await response.json() };
}
async function expectSaved(owner, body) { const result = await call(owner, body); assert.equal(result.status, 200, result.body.error); return result.body; }
async function cleanupFixture({ uid, app }) {
  assert.ok(uid.startsWith('smoke-reg-'));
  for (const bucket of ['registration-staging', 'registration-submitted']) {
    const attempts = await cloud.request(`/storage/v1/object/list/${bucket}`, { method: 'POST', body: { prefix: `${uid}/`, limit: 1000 } });
    for (const attempt of attempts || []) {
      const files = await cloud.request(`/storage/v1/object/list/${bucket}`, { method: 'POST', body: { prefix: `${uid}/${attempt.name}/`, limit: 1000 } });
      if (files.length) await cloud.request(`/storage/v1/object/${bucket}`, { method: 'DELETE', body: { prefixes: files.map(file => `${uid}/${attempt.name}/${file.name}`) } });
    }
  }
  for (const table of ['citizen_profiles', 'volunteer_applications', 'registration_locks']) await cloud.request(`/rest/v1/${table}?uid=eq.${uid}`, { method: 'DELETE' });
  await adminAuth(admin).deleteUser(uid); if (app) await deleteApp(app);
}
async function main() {
  try {
    const owner = await fixture(), other = await fixture();
    const profile = { fullName: 'Disposable Registration Fixture', phone: '0123456789', icNumber: '000101010001' };
    await expectSaved(owner, { action: 'citizen', expectedUid: owner.uid, ...profile });
    const saved = await owner.client.from('citizen_profiles').select('*').eq('uid', owner.uid).single(); assert.ifError(saved.error); assert.equal(saved.data.profile.fullName, profile.fullName);
    assert.equal((await other.client.from('citizen_profiles').select('*').eq('uid', owner.uid)).data.length, 0);
    assert.ok((await owner.client.from('citizen_profiles').update({ profile: {} }).eq('uid', owner.uid)).error);
    assert.equal((await call(other, { action: 'citizen', expectedUid: owner.uid, ...profile })).status, 403);
    console.log('PASS live Citizen save/reload, RLS privacy and client-write/UID denial');
    const attemptId = crypto.randomUUID(), pdf = Buffer.from('%PDF-1.7\nDisposable registration fixture.');
    const path = `${owner.uid}/${attemptId}`;
    assert.ok((await other.client.storage.from('registration-staging').upload(`${path}/identity`, pdf, { contentType: 'application/pdf' })).error);
    assert.ok((await owner.client.storage.from('registration-staging').upload(`${path}/identity`, pdf, { contentType: 'text/html' })).error);
    assert.ifError((await owner.client.storage.from('registration-staging').upload(`${path}/identity`, pdf, { contentType: 'application/pdf' })).error);
    assert.ok((await owner.client.storage.from('registration-staging').upload(`${path}/identity`, pdf, { contentType: 'application/pdf', upsert: true })).error);
    assert.ifError((await owner.client.storage.from('registration-staging').upload(`${path}/certificate`, pdf, { contentType: 'application/pdf' })).error);
    const input = { action: 'volunteer', expectedUid: owner.uid, ...profile, contactEmail: 'fixture@example.test', organisation: '', attemptId: attemptId.toUpperCase() };
    const concurrent = await Promise.all([call(owner, input), call(owner, input)]);
    assert.ok(concurrent.some(result => result.status === 200), concurrent.map(result => result.body.error).join('; '));
    assert.equal((await expectSaved(owner, input)).status, 'pending');
    const application = await owner.client.from('volunteer_applications').select('*').eq('uid', owner.uid).single(); assert.ifError(application.error); assert.equal(application.data.status, 'pending'); assert.equal(application.data.attempt_id, attemptId);
    const document = application.data.document_paths.identity;
    assert.ifError((await owner.client.storage.from('registration-submitted').download(document)).error);
    assert.ok((await other.client.storage.from('registration-submitted').download(document)).error);
    // Storage DELETE may return 200 with an empty list when RLS filters the row.
    // Assert the security outcome, not a particular HTTP error representation.
    const removal = await owner.client.storage.from('registration-submitted').remove([document]);
    assert.equal(removal.data?.length || 0, 0);
    assert.ifError((await owner.client.storage.from('registration-submitted').download(document)).error);
    assert.ok((await owner.client.from('volunteer_applications').update({ status: 'approved' }).eq('uid', owner.uid)).error);
    await expectSaved(owner, { action: 'discard', expectedUid: owner.uid, attemptId });
    assert.ifError((await owner.client.storage.from('registration-submitted').download(document)).error);
    console.log('PASS live Volunteer uploads/finalisation, concurrent retries, pending restriction and immutable private documents');
    const invalid = crypto.randomUUID(), prefix = `${other.uid}/${invalid}`;
    assert.ifError((await other.client.storage.from('registration-staging').upload(`${prefix}/identity`, Buffer.from('not a PDF'), { contentType: 'application/pdf' })).error);
    assert.ifError((await other.client.storage.from('registration-staging').upload(`${prefix}/certificate`, pdf, { contentType: 'application/pdf' })).error);
    assert.equal((await call(other, { ...input, expectedUid: other.uid, attemptId: invalid })).status, 400);
    assert.ok((await other.client.storage.from('registration-staging').download(`${prefix}/identity`)).error);
    console.log('PASS live spoofed-file rejection and failed-attempt cleanup');
  } finally {
    const results = await Promise.allSettled(fixtures.map(cleanupFixture));
    await deleteAdmin(admin);
    if (results.some(result => result.status === 'rejected')) throw new Error('Disposable registration fixture cleanup needs attention');
    console.log('All disposable registration accounts, records and files removed.');
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
