import { createHandler, verifyFirebaseToken } from './handler.ts';
import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet } from 'jose';
function equal(actual: unknown, expected: unknown) { if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
const user = { localId: 'fixture-user', emailVerified: true, validSince: '0', customAttributes: JSON.stringify({ anotherClaim: 'preserved' }) };
const token = 'a-valid-fixture-token';
const identity = { uid: user.localId, authTime: Math.floor(Date.now() / 1000) };
const request = (body: unknown = {}, origin?: string) => new Request('https://fixture.test', { method: 'POST', headers: { Authorization: `Bearer ${token}`, ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify(body) });
Deno.test('no bearer token or arbitrary body cannot mutate any account', async () => {
  let writes = 0;
  const handle = createHandler({ verify: async () => identity, lookup: async () => user, update: async () => { writes++; } }, ['http://localhost:5173']);
  equal((await handle(new Request('https://fixture.test', { method: 'POST' }))).status, 401);
  equal((await handle(request({ uid: 'victim', role: 'service_role' }))).status, 400);
  equal(writes, 0);
});
Deno.test('only caller receives fixed authenticated claim and other claims survive', async () => {
  let write: unknown;
  const handle = createHandler({ verify: async () => identity, lookup: async uid => { equal(uid, user.localId); return user; }, update: async (uid, claims) => { write = { uid, claims }; } }, []);
  equal((await handle(request())).status, 200);
  equal(write, { uid: user.localId, claims: { anotherClaim: 'preserved', role: 'authenticated' } });
});
Deno.test('disabled, revoked, unverified and privileged-role accounts cannot be changed', async () => {
  for (const override of [{ disabled: true }, { validSince: String(identity.authTime + 1) }, { emailVerified: false }, { customAttributes: '{"role":"service_role"}' }]) {
    let writes = 0;
    const handle = createHandler({ verify: async () => identity, lookup: async () => ({ ...user, ...override }), update: async () => { writes++; } }, []);
    const response = await handle(request());
    equal(response.status >= 400, true); equal(writes, 0);
  }
});
Deno.test('repeated bootstrap is idempotent; CORS does not grant identity', async () => {
  const handle = createHandler({ verify: async () => identity, lookup: async () => ({ ...user, customAttributes: '{"role":"authenticated"}' }), update: async () => { throw new Error('Unexpected write'); } }, ['http://localhost:5173']);
  equal((await handle(request())).status, 200);
  equal((await handle(request({}, 'https://untrusted.example'))).status, 403);
  equal((await handle(new Request('https://fixture.test', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173' } }))).status, 204);
});
Deno.test('real JWT signatures, project, expiry and email verification are validated', async () => {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = await exportJWK(publicKey); jwk.kid = 'fixture';
  const keys = createLocalJWKSet({ keys: [jwk] });
  const now = Math.floor(Date.now() / 1000);
  async function signed(overrides = {}) { return await new SignJWT({ sub: 'fixture-user', iss: 'https://securetoken.google.com/rescuflow', aud: 'rescuflow', iat: now, exp: now + 600, auth_time: now, email_verified: true, ...overrides }).setProtectedHeader({ alg: 'RS256', kid: 'fixture' }).sign(privateKey); }
  equal((await verifyFirebaseToken(await signed(), keys)).uid, 'fixture-user');
  for (const overrides of [{ aud: 'another-project' }, { iss: 'https://evil.test' }, { exp: now - 10 }, { email_verified: false }, { auth_time: now + 1000 }]) {
    let rejected = false;
    try { await verifyFirebaseToken(await signed(overrides), keys); } catch { rejected = true; }
    equal(rejected, true);
  }
  let rejected = false;
  try { await verifyFirebaseToken('invalid.token.signature', keys); } catch { rejected = true; }
  equal(rejected, true);
});
