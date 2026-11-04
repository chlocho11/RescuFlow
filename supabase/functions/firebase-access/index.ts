import { createHandler } from './handler.ts';
import { firebase } from './firebase.ts';
const origins = (Deno.env.get('ALLOWED_ORIGINS') || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(value => value.trim()).filter(Boolean);
// Supabase-native JWT checks are disabled; the handler verifies Firebase JWTs.
export default { fetch: createHandler(firebase, origins) };
