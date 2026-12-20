import { writeFile } from 'node:fs/promises';
const allowed = ['VITE_GOOGLE_MAPS_API_KEY', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_CITIZEN_PUSH_VAPID_PUBLIC_KEY'];
const config = JSON.parse(process.env.PUBLIC_CONFIG || '{}');
if (Object.keys(config).some(key => !allowed.includes(key))) throw Error('Unexpected production configuration key');
for (const key of allowed) {
  if (typeof config[key] !== 'string' || !config[key].trim() || /[\r\n]/.test(config[key])) throw Error('Missing or invalid public configuration: ' + key);
}
if (!config.VITE_SUPABASE_URL.startsWith('https://')) throw Error('Production Supabase must use HTTPS');
await writeFile('user-web/.env.production.local', allowed.map(key => key + '=' + JSON.stringify(config[key])).join('\n') + '\n');
