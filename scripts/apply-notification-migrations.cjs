// Exact owner-approved migration pair only. Does not run `db push`.
const { readFileSync, writeFileSync, mkdtempSync, unlinkSync, rmdirSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { resolve, join } = require('node:path');
const { tmpdir } = require('node:os');
const { executable } = require('../supabase/scripts/cloud.cjs');
const migrations = [
 ['202612070001', 'app_notifications'],
 ['202612070002', 'monitoring_notifications'],
];
function executeBatch(batch) {
 const directory=mkdtempSync(join(tmpdir(),'rescuflow-notification-migration-'));
 const temporary=join(directory,'migration.sql');
 try {
  writeFileSync(temporary,batch,{encoding:'utf8',flag:'wx'});
  execFileSync(executable(), ['db','query','--remote=hakzfybequdjnkczexhy','--file',temporary,'--yes'], {stdio:['ignore','pipe','pipe'],timeout:90000,maxBuffer:2*1024*1024});
 } finally { try { unlinkSync(temporary); } finally { rmdirSync(directory); } }
}
if (process.argv[2] !== '--confirm-rescuflow') throw Error('Explicit project confirmation required.');
try {
 for (const [version, name] of migrations) {
  const file = `supabase/migrations/${version}_${name}.sql`;
  const sql = readFileSync(resolve(file), 'utf8').replace(/\r\n/g,'\n');
  const committed = execFileSync('git',['show',`HEAD:${file}`],{encoding:'utf8'}).replace(/\r\n/g,'\n');
  const body=sql.replace(/^(?:\s|--[^\n]*(?:\n|$))*/, '');
  if (sql !== committed || !/^begin;/i.test(body) || !/commit;\s*$/i.test(sql)) throw Error('Migration differs from reviewed commit or is not transactional.');
  const hash = createHash('sha256').update(sql).digest('hex');
  const delimiter = '$rescuflow_notification_migration$';
  if (sql.includes(delimiter)) throw Error('Unexpected migration delimiter.');
  const prior=JSON.parse(execFileSync(executable(),['db','query','--remote=hakzfybequdjnkczexhy','--read-only',`select name,statements from supabase_migrations.schema_migrations where version='${version}'`,'--output=json'],{stdio:['ignore','pipe','pipe'],timeout:60000}).toString());
  if(prior.rows?.length) {
   // The first deployment helper used replacement-text $$ escaping inside its
   // history literal. Actual DDL was unaffected. Retain that original record
   // and append the exact reviewed source, only for this known exact mismatch.
   const malformed=sql.replace(/\$\$/g, () => '$');
   if(version==='202612070001' && prior.rows.length===1 && prior.rows[0].name===name && prior.rows[0].statements?.length===1 && prior.rows[0].statements[0]===malformed) {
    executeBatch(`begin; update supabase_migrations.schema_migrations set statements=statements||array[${delimiter}${sql}${delimiter}] where version='${version}'; commit;`);
    prior.rows[0].statements.push(sql);
    console.log(JSON.stringify({version,historyCorrection:'retained original and appended exact reviewed source'}));
   }
   if(prior.rows.length!==1 || prior.rows[0].name!==name || !prior.rows[0].statements?.some(statement=>statement.replace(/\r\n/g,'\n')===sql)) {
    console.error(JSON.stringify({version,count:prior.rows.length,name:prior.rows[0].name,statementType:typeof prior.rows[0].statements,statementHashes:Array.isArray(prior.rows[0].statements)?prior.rows[0].statements.map(statement=>createHash('sha256').update(statement.replace(/\r\n/g,'\n')).digest('hex')):null,expectedHash:hash}));
    throw Error('Existing migration history differs from reviewed source.');
   }
   console.log(JSON.stringify({version,name,sha256:hash,alreadyApplied:true})); continue;
  }
  const history = `insert into supabase_migrations.schema_migrations(version,statements,name) values('${version}',array[${delimiter}${sql}${delimiter}],'${name}');`;
  const batch = sql.replace(/^begin;/im, 'begin;\nset local lock_timeout=\'5s\';\nset local statement_timeout=\'60s\';')
    .replace(/commit;\s*$/i, () => `${history}\ncommit;\n`);
  executeBatch(batch);
  console.log(JSON.stringify({version,name,sha256:hash,applied:true}));
 }
} catch(error) { console.error(error.stderr?.toString() || error.message || 'Notification migration failed'); process.exitCode=1; }
