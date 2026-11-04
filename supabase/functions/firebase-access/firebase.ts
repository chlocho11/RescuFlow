import { createRemoteJWKSet, importPKCS8, SignJWT } from 'jose';
import { AccessError, type FirebaseUser, verifyFirebaseToken } from './handler.ts';
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'), { timeoutDuration: 10000 });
let cachedToken: { token: string; until: number } | undefined;
async function accessToken() {
  if (cachedToken && cachedToken.until > Date.now()) return cachedToken.token;
  const credential = JSON.parse(Deno.env.get('FIREBASE_SERVICE_ACCOUNT') || '{}');
  if (credential.project_id !== 'rescuflow' || credential.client_email !== 'supabase-firebase-access@rescuflow.iam.gserviceaccount.com' || typeof credential.private_key !== 'string') throw new Error('Credential unavailable');
  const key = await importPKCS8(credential.private_key, 'RS256');
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/identitytoolkit' })
    .setProtectedHeader({ alg: 'RS256' }).setIssuer(credential.client_email)
    .setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('5m').sign(key);
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Credential exchange unavailable');
  const result = await response.json();
  if (typeof result.access_token !== 'string') throw new Error('Invalid credential response');
  cachedToken = { token: result.access_token, until: Date.now() + Math.min(Number(result.expires_in) - 60, 3000) * 1000 };
  return cachedToken.token;
}
async function command(action: string, body: unknown) {
  const token = await accessToken();
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/rescuflow/accounts:${action}`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Firebase operation unavailable');
  return await response.json();
}
export const firebase = {
  verify: (token: string) => verifyFirebaseToken(token, keys),
  async lookup(uid: string): Promise<FirebaseUser> {
    const result = await command('lookup', { localId: [uid] });
    if (!result.users?.length) throw new AccessError(401, 'Sign in again before connecting.');
    return result.users[0];
  },
  async update(uid: string, claims: Record<string, unknown>) {
    const customAttributes = JSON.stringify(claims);
    if (new TextEncoder().encode(customAttributes).byteLength > 1000) throw new Error('Claims too large');
    await command('update', { localId: uid, customAttributes });
  },
};
