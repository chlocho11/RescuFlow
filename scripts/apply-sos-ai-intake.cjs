// Explicitly approved queue migration only. Never activates intake or a provider.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const cli='C:/Users/chloe/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe';
const folder=path.join(root,'docs/reports/evidence/2026-11-30-intake-activation');
fs.mkdirSync(folder,{recursive:true});
const version='202611300001', name='sos_ai_submission_queue';
const bytes=fs.readFileSync(path.join(root,'supabase/migrations',`${version}_${name}.sql`));
if(crypto.createHash('sha256').update(bytes).digest('hex')!=='b81ea0f4c89efe47107447fb1eac86b93bdf739d7e5a7943354175d0bcf59159') throw Error('Unreviewed migration bytes');
function query(file,readOnly=true){
  return JSON.parse(execFileSync(cli,['db','query','--remote=hakzfybequdjnkczexhy','--file',file,
    '--output','json',readOnly?'--read-only':'--yes'],{cwd:root,encoding:'utf8',timeout:90000,stdio:['ignore','pipe','pipe']}));
}
const beforeSql=path.join(folder,'before.sql');
fs.writeFileSync(beforeSql,"select (select jsonb_agg(version order by version) from supabase_migrations.schema_migrations) as versions, to_regclass('public.sos_ai_submission_settings') is null as settings_absent, pg_get_functiondef('public.claim_sos_ai_job(uuid[])'::regprocedure) as legacy_claim_checkpoint;");
const before=query(beforeSql);
const current=before.rows[0];
if(current.versions.includes(version)||!current.settings_absent) throw Error('Queue already present; re-audit before any action');
for(const required of ['202611240001','202611280002','202611290001']) if(!current.versions.includes(required)) throw Error('Missing prerequisite');
if(!fs.existsSync(path.join(folder,'before.json')))fs.writeFileSync(path.join(folder,'before.json'),JSON.stringify(before,null,2));
if(process.argv[2]!=='--apply-confirmed-intake'){console.log('Read-only preflight passed. No deployment or activation.');process.exit(0);}
const sql=bytes.toString('utf8');
if(!/^begin;\s/i.test(sql)||!/commit;\s*$/i.test(sql))throw Error('Expected transaction');
const application=path.join(folder,'application.sql');
fs.writeFileSync(application,`begin;\nset local lock_timeout='5s';\nset local statement_timeout='60s';\n${sql.replace(/^begin;\s*/i,'').replace(/commit;\s*$/i,'')}\ninsert into supabase_migrations.schema_migrations(version,name,statements) values('${version}','${name}',array[$intake_source$${sql}$intake_source$]);\ncommit;\n`);
fs.writeFileSync(path.join(folder,'application-result.json'),JSON.stringify(query(application,false),null,2));
const afterSql=path.join(folder,'after.sql');
fs.writeFileSync(afterSql,"select (select jsonb_agg(version order by version) from supabase_migrations.schema_migrations) as versions, (select enabled from public.sos_ai_submission_settings where singleton) as intake_enabled, has_table_privilege('anon','public.sos_ai_submission_settings','SELECT') as anon_settings_read, has_function_privilege('authenticated','public.claim_saved_sos_ai_job()','EXECUTE') as browser_claim, to_regprocedure('public.set_saved_sos_ai_evidence(uuid,uuid,jsonb)') is not null as evidence_command_present;");
const after=query(afterSql);fs.writeFileSync(path.join(folder,'after.json'),JSON.stringify(after,null,2));
const delta=after.rows[0].versions.filter(v=>!current.versions.includes(v));
if(delta.length!==1||delta[0]!==version||after.rows[0].intake_enabled!==false||after.rows[0].anon_settings_read||after.rows[0].browser_claim)throw Error('Post-application verification failed');
console.log('Applied exactly 202611300001, history recorded atomically. Intake disabled; browser claim denied; other migrations unchanged.');
