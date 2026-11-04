// API fallback for networks blocking Postgres port 5432/6543. Records the same
// version in Supabase migration history atomically with the registration schema.
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { execFileSync } = require('node:child_process');
if (process.argv[2] !== '--confirm-rescuflow') throw new Error('Explicit project confirmation required');
const version = '202611040001';
const sql = fs.readFileSync(path.resolve(__dirname, `../migrations/${version}_registration.sql`), 'utf8');
const cache = path.join(process.env.LOCALAPPDATA, 'npm-cache/_npx');
const exe = fs.readdirSync(cache).map(name => path.join(cache, name, 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe')).find(file => fs.existsSync(file));
if (!exe) throw new Error('Run npx supabase --version first');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'rescuflow-migration-'));
try {
  const file = path.join(temp, 'migration.sql');
  const history = `create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations(version text primary key, statements text[], name text); insert into supabase_migrations.schema_migrations(version, statements, name) values('${version}', array[$migration$${sql}$migration$], 'registration');`;
  fs.writeFileSync(file, `begin;\n${sql}\n${history}\ncommit;\n`);
  execFileSync(exe, ['db', 'query', '--remote=hakzfybequdjnkczexhy', '--file', file, '--yes'], { cwd: path.resolve(__dirname, '../..'), stdio: ['ignore', 'pipe', 'pipe'], timeout: 90000 });
  console.log(`Registration migration ${version} applied and recorded atomically.`);
} catch (error) { console.error(error.stderr?.toString() || 'Migration failed'); process.exitCode = 1; }
finally { fs.unlinkSync(path.join(temp, 'migration.sql')); fs.rmdirSync(temp); }
