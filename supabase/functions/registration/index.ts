import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { firebase } from '../firebase-access/firebase.ts';
import { AccessError } from '../firebase-access/handler.ts';
import { RegistrationError, validateProfile, validateFile, validateAttempt } from './validation.ts';
let client: SupabaseClient;
function admin() {
  if (!client) {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
    const key = keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!key) throw new Error('Backend key unavailable');
    client = createClient(Deno.env.get('SUPABASE_URL')!, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(15000) }) } });
  }
  return client;
}
function checked<T>(result: { data: T; error: { code?: string } | null }): T {
  if (result.error) {
    if (result.error.code === '55P03') throw new RegistrationError(409, 'A submission is processing. Wait briefly, then reload your status.');
    if (result.error.code === '23505') throw new RegistrationError(409, 'An application already exists. Reload your status.');
    throw new Error('Database operation failed');
  }
  return result.data;
}
async function application(uid: string) { return checked(await admin().from('volunteer_applications').select('attempt_id:submission_attempt_id,status:application_status').eq('firebase_uid', uid).maybeSingle()); }
const paths = (uid: string, attempt: string) => ['identity', 'certificate'].map(kind => `${uid}/${attempt}/${kind}`);
async function removeAttempt(uid: string, attempt: string) {
  const saved = await application(uid);
  const stage = await admin().storage.from('registration-staging').remove(paths(uid, attempt));
  if (stage.error) throw new Error('Staging cleanup failed');
  if (saved?.attempt_id === attempt) return;
  const submitted = await admin().storage.from('registration-submitted').remove(paths(uid, attempt));
  if (submitted.error) throw new Error('Submitted cleanup failed');
}
async function leased(uid: string, attempt: string, action: () => Promise<unknown>) {
  const previous = checked(await admin().rpc('registration_acquire', { p_uid: uid, p_attempt: attempt }));
  try {
    if (previous && previous !== attempt) await removeAttempt(uid, previous);
    return await action();
  } finally {
    // If cleanup fails retain the expiring lease; a later attempt recovers it.
    await removeAttempt(uid, attempt);
    checked(await admin().rpc('registration_release', { p_uid: uid, p_attempt: attempt }));
  }
}
async function run(req: Request) {
  const match = req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]+)$/);
  if (!match || match[1].length > 8192) throw new RegistrationError(401, 'Sign in before saving.');
  let identity;
  try { identity = await firebase.verify(match[1]); } catch (error) { if (error instanceof AccessError) throw error; throw new RegistrationError(401, 'Sign in again before saving.'); }
  const user = await firebase.lookup(identity.uid);
  if (user.localId !== identity.uid || user.disabled || identity.authTime < Number(user.validSince || 0)) throw new RegistrationError(401, 'Sign in again before saving.');
  if (!user.emailVerified) throw new RegistrationError(403, 'Verify your email before saving.');
  const reader = req.body?.getReader(); let count = 0; const chunks: Uint8Array[] = [];
  if (reader) { while (true) { const part = await reader.read(); if (part.done) break; count += part.value.length;
    if (count > 8192) { await reader.cancel(); throw new RegistrationError(413, 'Request too large.'); } chunks.push(part.value); } }
  let body;
  try { body = JSON.parse(new TextDecoder().decode(Uint8Array.from(chunks.flatMap(chunk => [...chunk])))); } catch { throw new RegistrationError(400, 'Invalid registration request.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RegistrationError(400, 'Invalid registration request.');
  const { action, expectedUid, attemptId: rawAttempt, ...input } = body;
  const uid = identity.uid;
  if (expectedUid !== uid) throw new RegistrationError(403, 'Your account changed. Sign in again before saving.');
  if (action === 'citizen') {
    if (rawAttempt !== undefined) throw new RegistrationError(400, 'Unexpected submission reference.');
    const profile = { ...validateProfile(input), uid, schemaVersion: 1, phoneVerified: false, email: user.email || '' };
    checked(await admin().from('citizen_profiles').upsert({ firebase_uid: uid, profile_data: profile, updated_at: new Date().toISOString() }, { onConflict: 'firebase_uid' }));
    return { saved: true };
  }
  const attempt = validateAttempt(rawAttempt);
  if (action === 'discard') {
    if (Object.keys(input).length) throw new RegistrationError(400, 'Unexpected cleanup fields.');
    await leased(uid, attempt, async () => await removeAttempt(uid, attempt)); return { discarded: true };
  }
  if (action !== 'volunteer') throw new RegistrationError(400, 'Unknown registration command.');
  const profile = { ...validateProfile(input, true), uid, schemaVersion: 1, phoneVerified: false };
  const existing = await application(uid);
  if (existing) {
    if (existing.attempt_id === attempt) return { saved: true, status: existing.status };
    throw new RegistrationError(409, 'An application already exists. Reload your status.');
  }
  return await leased(uid, attempt, async () => {
    const current = await application(uid);
    if (current) {
      if (current.attempt_id === attempt) return { saved: true, status: current.status };
      throw new RegistrationError(409, 'An application already exists. Reload your status.');
    }
    const files = [];
    for (const path of paths(uid, attempt)) {
      const { data, error } = await admin().storage.from('registration-staging').download(path);
      if (error || !data) throw new RegistrationError(412, 'Both documents must finish uploading. Please retry.');
      if (data.size > 5242880) throw new RegistrationError(400, 'Each document must be up to 5 MB.');
      const bytes = new Uint8Array(await data.arrayBuffer()); validateFile(data.type, bytes);
      files.push({ path, mime: data.type, bytes });
    }
    // Upload the validated byte snapshot, not a mutable source reference.
    for (const file of files) {
      const { error } = await admin().storage.from('registration-submitted').upload(file.path, file.bytes, { contentType: file.mime, upsert: false });
      if (error) throw new RegistrationError(412, 'Document finalisation failed. Please retry with both files.');
    }
    const [identityPath, certificatePath] = paths(uid, attempt);
    checked(await admin().rpc('registration_finish', { p_uid: uid, p_attempt: attempt, p_profile: profile, p_paths: { identity: identityPath, certificate: certificatePath } }));
    return { saved: true, status: 'pending' };
  });
}
export default { async fetch(req: Request) {
  const origin = req.headers.get('origin');
  const origins = (Deno.env.get('ALLOWED_ORIGINS') || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(value => value.trim());
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin' });
  if (origin && origins.includes(origin)) { headers.set('Access-Control-Allow-Origin', origin); headers.set('Access-Control-Allow-Headers', 'authorization,apikey,content-type,x-client-info'); headers.set('Access-Control-Allow-Methods', 'POST,OPTIONS'); }
  const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers });
  if (origin && !origins.includes(origin)) return reply(403, { error: 'Origin not allowed.' });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return reply(405, { error: 'Use POST.' });
  try { return reply(200, await run(req)); }
  catch (error) { if (error instanceof RegistrationError || error instanceof AccessError) return reply(error.status, { error: error.message }); return reply(503, { error: 'Registration could not be confirmed. Reload your status before retrying.' }); }
} };
