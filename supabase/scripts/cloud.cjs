// Privileged tooling only; do not import into frontend code. Keys stay in memory.
const fs = require('node:fs'); const path = require('node:path'); const { execFileSync } = require('node:child_process');
const base = 'https://hakzfybequdjnkczexhy.supabase.co';
function executable() {
  const cache = path.join(process.env.LOCALAPPDATA, 'npm-cache/_npx');
  const found = fs.readdirSync(cache).map(name => path.join(cache, name, 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe')).find(file => fs.existsSync(file));
  if (!found) throw new Error('Supabase CLI unavailable'); return found;
}
let key;
function serverKey() {
  if (key) return key;
  const result = JSON.parse(execFileSync(executable(), ['projects', 'api-keys', '--remote=hakzfybequdjnkczexhy', '--reveal', '--output=json'], { cwd: path.resolve(__dirname, '../..'), stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 }).toString());
  function find(value) {
    if (typeof value === 'string' && /^sb_secret_[A-Za-z0-9_-]+$/.test(value)) return value;
    if (value && typeof value === 'object') for (const child of Object.values(value)) { const found = find(child); if (found) return found; }
  }
  key = find(result); if (!key) throw new Error('Server API key unavailable'); return key;
}
async function request(route, { method = 'GET', body, headers = {}, raw = false } = {}) {
  const response = await fetch(`${base}${route}`, { method, headers: { apikey: serverKey(), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...headers },
    ...(body !== undefined ? { body: raw ? body : JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Supabase operation failed (${response.status})`);
  if (raw) return Buffer.from(await response.arrayBuffer());
  const text = await response.text(); return text ? JSON.parse(text) : null;
}
module.exports = { base, serverKey, request, executable };
