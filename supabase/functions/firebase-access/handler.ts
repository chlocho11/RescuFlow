import { jwtVerify, type JWTVerifyGetKey } from 'jose';
export class AccessError extends Error { constructor(public status: number, message: string) { super(message); } }
export type Identity = { uid: string; authTime: number };
export type FirebaseUser = { localId: string; email?: string; emailVerified?: boolean; disabled?: boolean; validSince?: string; customAttributes?: string };
type Dependencies = { verify(token: string): Promise<Identity>; lookup(uid: string): Promise<FirebaseUser>; update(uid: string, claims: Record<string, unknown>): Promise<void> };
export async function verifyFirebaseToken(token: string, keys: JWTVerifyGetKey): Promise<Identity> {
  const { payload } = await jwtVerify(token, keys, { algorithms: ['RS256'], issuer: 'https://securetoken.google.com/rescuflow', audience: 'rescuflow', requiredClaims: ['exp', 'iat', 'sub', 'auth_time'] });
  const now = Math.floor(Date.now() / 1000);
  if (!payload.sub || payload.sub.length > 128 || typeof payload.auth_time !== 'number' || !Number.isInteger(payload.auth_time) || payload.auth_time > now + 30 || (payload.iat ?? Infinity) > now + 30)
    throw new AccessError(401, 'Sign in again before connecting.');
  if (payload.email_verified !== true) throw new AccessError(403, 'Verify your email before connecting.');
  return { uid: payload.sub, authTime: payload.auth_time };
}
export function createHandler(deps: Dependencies, allowedOrigins: string[]) {
  return async (req: Request): Promise<Response> => {
    const origin = req.headers.get('origin');
    const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin' });
    if (origin && allowedOrigins.includes(origin)) {
      headers.set('Access-Control-Allow-Origin', origin);
      headers.set('Access-Control-Allow-Headers', 'authorization,apikey,content-type,x-client-info');
      headers.set('Access-Control-Allow-Methods', 'POST,OPTIONS');
    }
    const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
    if (origin && !allowedOrigins.includes(origin)) return reply(403, { error: 'Origin not allowed.' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method !== 'POST') return reply(405, { error: 'Use POST.' });
    const match = req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]+)$/);
    if (!match || match[1].length > 8192) return reply(401, { error: 'Sign in before connecting.' });
    try {
      const reader = req.body?.getReader(); let size = 0; const chunks: Uint8Array[] = [];
      if (reader) {
        while (true) { const part = await reader.read(); if (part.done) break; size += part.value.length;
          if (size > 1024) { await reader.cancel(); throw new AccessError(413, 'Request too large.'); } chunks.push(part.value); }
      }
      const body = new TextDecoder().decode(Uint8Array.from(chunks.flatMap(chunk => [...chunk])));
      let input;
      try { input = JSON.parse(body || '{}'); } catch { throw new AccessError(400, 'Invalid request.'); }
      if (!input || Array.isArray(input) || typeof input !== 'object' || Object.keys(input).length) throw new AccessError(400, 'No user or role fields are accepted.');
      let identity;
      try { identity = await deps.verify(match[1]); } catch (error) { if (error instanceof AccessError) throw error; throw new AccessError(401, 'Sign in again before connecting.'); }
      const user = await deps.lookup(identity.uid);
      if (user.localId !== identity.uid || user.disabled || identity.authTime < Number(user.validSince || 0)) throw new AccessError(401, 'Sign in again before connecting.');
      if (!user.emailVerified) throw new AccessError(403, 'Verify your email before connecting.');
      const claims = JSON.parse(user.customAttributes || '{}');
      if (!claims || typeof claims !== 'object' || Array.isArray(claims)) throw new Error('Invalid stored claims');
      if (claims.role !== undefined && claims.role !== 'authenticated') throw new AccessError(409, 'Your account requires administrator assistance.');
      if (claims.role !== 'authenticated') await deps.update(identity.uid, { ...claims, role: 'authenticated' });
      return reply(200, { connected: true });
    } catch (error) {
      if (error instanceof AccessError) return reply(error.status, { error: error.message });
      return reply(503, { error: 'Access setup is temporarily unavailable. Please retry.' });
    }
  };
}
