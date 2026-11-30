// Owner-approved three-version application only. No provider or worker execution.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const cli = 'C:/Users/chloe/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe';
const target = 'hakzfybequdjnkczexhy';
const approved = [
  ['202611240001', 'sos_ai', 'cd13fa72da57c7f224b1c1940e064756ba54b40b44a018f44b7351b572135791'],
  ['202611280002', 'sos_ai_cleaned_message', '1c12fc6b922bfe3e68606a4f5c523713f40ca8e4e7f9cfb8d328ea7e4c7bb71d'],
  ['202611290001', 'sos_review_priority', '52265e012bce73bdca350eeee832aabcde2f57d6b7d5f28b612a66c913ca7734'],
];
const evidence = path.join(root, 'docs/reports/evidence/2026-11-30-hosted-ai-application');
fs.mkdirSync(evidence, { recursive: true });
function query(file, readOnly = true) {
  const args = ['db', 'query', `--remote=${target}`, '--file', file, '--output', 'json', readOnly ? '--read-only' : '--yes'];
  return JSON.parse(execFileSync(cli, args, { cwd: root, encoding: 'utf8', timeout: 90000, stdio: ['ignore', 'pipe', 'pipe'] }));
}
const sources = approved.map(([version, name, hash]) => {
  const bytes = fs.readFileSync(path.join(root, 'supabase/migrations', `${version}_${name}.sql`));
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== hash) throw Error(`Unreviewed source: ${version}`);
  const sql = bytes.toString('utf8');
  if (!/^begin;\s/i.test(sql) || !/commit;\s*$/i.test(sql)) throw Error('Expected one transaction');
  return { version, name, sql };
});
const catalog = path.join(root, 'docs/reports/evidence/2026-11-30-hosted-ai-audit/catalog.sql');
const before = query(catalog);
const versions = before.rows[0].audit.migrations.map(x => x.version);
if (approved.some(([v]) => versions.includes(v))) throw Error('One or more versions already applied; re-audit before continuing');
if (!fs.existsSync(path.join(evidence, 'before.json'))) fs.writeFileSync(path.join(evidence, 'before.json'), JSON.stringify(before, null, 2));
const checkpoint = path.join(evidence, 'checkpoint.sql');
fs.writeFileSync(checkpoint, "select pg_get_functiondef('public.review_citizen_sos(uuid,text,text)'::regprocedure) as original_review_definition;");
if (!fs.existsSync(path.join(evidence, 'checkpoint-result.json'))) fs.writeFileSync(path.join(evidence, 'checkpoint-result.json'), JSON.stringify(query(checkpoint), null, 2));
if (process.argv[2] !== '--apply-confirmed-three') {
  console.log('Preflight passed: exact hashes, hosted baseline, original review definition captured. No changes applied.');
  process.exit(0);
}
for (const { version, name, sql } of sources) {
  const body = sql.replace(/^begin;\s*/i, '').replace(/commit;\s*$/i, '');
  const file = path.join(evidence, `${version}-application.sql`);
  const history = `insert into supabase_migrations.schema_migrations(version,name,statements) values('${version}','${name}',array[$approved_source$${sql}$approved_source$]);`;
  fs.writeFileSync(file, `begin;\nset local lock_timeout='5s';\nset local statement_timeout='60s';\n${body}\n${history}\ncommit;\n`);
  const result = query(file, false);
  fs.writeFileSync(path.join(evidence, `${version}-result.json`), JSON.stringify(result, null, 2));
  console.log(`Applied and recorded ${version}_${name}`);
}
const after = query(catalog);
fs.writeFileSync(path.join(evidence, 'after.json'), JSON.stringify(after, null, 2));
const next = after.rows[0].audit.migrations.map(x => x.version);
const added = next.filter(v => !versions.includes(v));
if (added.length !== 3 || added.some(v => !approved.some(([a]) => a === v))) throw Error('Unexpected migration history delta');
console.log('Verified exactly three added versions; all other history unchanged.');
