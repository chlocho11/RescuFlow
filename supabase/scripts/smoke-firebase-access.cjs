const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');
const deps = createRequire(path.resolve(__dirname, '../../functions/package.json'));
const { initializeApp: initAdmin, deleteApp: deleteAdmin } = deps('firebase-admin/app');
const { getAuth: adminAuth } = deps('firebase-admin/auth');
const { initializeApp, deleteApp } = deps('firebase/app');
const { getAuth, signInWithEmailAndPassword } = deps('firebase/auth');
const cli = require(path.join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/auth.js'));
if (process.argv[2] !== '--confirm-rescuflow') throw new Error('Explicit project confirmation required');
const account = cli.getGlobalDefaultAccount();
const credential = { async getAccessToken() { const token = await cli.getAccessToken(account.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform']); return { access_token: token.access_token, expires_in: 3600 }; } };
const admin = initAdmin({ projectId: 'rescuflow', credential }, 'supabase-access-smoke');
const base = 'https://hakzfybequdjnkczexhy.supabase.co';
const publicKey = 'sb_publishable_wTGw3f7wdoVqZ9YNdI8Raw_Whqs3_z0';
const fixtures = [];
async function call(token, body = {}) {
  const response = await fetch(`${base}/functions/v1/firebase-access`, { method: 'POST', headers: { apikey: publicKey, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  return { status: response.status, body: await response.json() };
}
async function main() {
  try {
    assert.equal((await call()).status, 401);
    assert.equal((await call('bad.jwt.token')).status, 401);
    for (const verified of [true, false]) {
      const uid = `smoke-supa-${crypto.randomUUID()}`, password = `Smoke-${crypto.randomUUID()}!`, email = `${uid}@example.test`;
      await adminAuth(admin).createUser({ uid, email, password, emailVerified: verified }); fixtures.push({ uid });
      await adminAuth(admin).setCustomUserClaims(uid, { smokeMarker: 'preserved' });
      const app = initializeApp({ projectId: 'rescuflow', apiKey: 'AIzaSyAd-ca8ZLqPBaig4U-KDvkumUCCI_yItn4' }, uid); fixtures.at(-1).app = app;
      const { user } = await signInWithEmailAndPassword(getAuth(app), email, password);
      const token = await user.getIdToken();
      const result = await call(token);
      assert.equal(result.status, verified ? 200 : 403, `Access handler returned ${result.status}: ${result.body.error || ''}`);
      if (verified) {
        const fresh = await user.getIdTokenResult(true);
        assert.equal(fresh.claims.role, 'authenticated'); assert.equal(fresh.claims.smokeMarker, 'preserved');
        assert.equal((await call(fresh.token)).status, 200);
        assert.equal((await call(fresh.token, { uid: 'another-user' })).status, 400);
      }
    }
    console.log('PASS live invalid-token/unverified denial, fixed caller claim, preservation, refresh and idempotent retry');
  } finally {
    for (const { uid, app } of fixtures) { assert.ok(uid.startsWith('smoke-supa-')); await adminAuth(admin).deleteUser(uid); if (app) await deleteApp(app); }
    await deleteAdmin(admin); console.log('Disposable access-test accounts removed.');
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
