// Exact submitted-SOS routing dependency pair only; one atomic transaction.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');const {createHash}=require('node:crypto');
const {executable}=require('../supabase/scripts/cloud.cjs');const cli=executable(),project='hakzfybequdjnkczexhy';
const exact=[['202612150003','route_to_live_citizen'],['202612160001','route_to_submitted_sos']];
function query(sql){return JSON.parse(execFileSync(cli,['db','query','--remote='+project,'--read-only',sql,'--output=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000})).rows;}
try{
 const before=query('select version,name from supabase_migrations.schema_migrations order by version');
 if(!['202612150001','202612150002'].every(v=>before.some(r=>r.version===v)))throw Error('Live-location/base-route prerequisite missing');
 let batch="begin;\nset local lock_timeout='5s';\nset local statement_timeout='60s';\n";const pending=[];
 for(const [version,name] of exact){const file='supabase/migrations/'+version+'_'+name+'.sql';const sql=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const committed=execFileSync('git',['show','HEAD:'+file],{encoding:'utf8'}).replace(/\r\n/g,'\n');
 if(sql!==committed||!/^begin;/i.test(sql)||!/commit;\s*$/i.test(sql))throw Error('Migration source is uncommitted or nontransactional');
 const prior=query("select name,statements from supabase_migrations.schema_migrations where version='"+version+"'");
 if(prior.length){if(prior.length!==1||prior[0].name!==name||!prior[0].statements?.some(s=>s.replace(/\r\n/g,'\n')===sql))throw Error('Existing migration source mismatch');console.log(JSON.stringify({version,alreadyApplied:true}));continue;}
 const delimiter='$rescuflow_route_source$';if(sql.includes(delimiter))throw Error('Unexpected delimiter');
 batch+=sql.replace(/^begin;/i,'').replace(/commit;\s*$/i,'')+'\n';
 batch+="insert into supabase_migrations.schema_migrations(version,name,statements) values('"+version+"','"+name+"',array["+delimiter+sql+delimiter+"]);\n";
 pending.push({version,name,sql});console.log(JSON.stringify({version,name,sha256:createHash('sha256').update(sql).digest('hex')}));
 }
 if(process.argv[2]!=='--confirm-rescuflow'){console.log(JSON.stringify({auditOnly:true,pending:pending.map(r=>r.version)}));process.exit(0);}
 if(pending.length){const directory=fs.mkdtempSync(path.join(os.tmpdir(),'rescuflow-route-'));const file=path.join(directory,'migration.sql');try{fs.writeFileSync(file,batch+'commit;\n');execFileSync(cli,['db','query','--remote='+project,'--file',file,'--yes'],{stdio:['ignore','pipe','pipe'],timeout:90000,maxBuffer:2097152});}finally{fs.unlinkSync(file);fs.rmdirSync(directory);}}
 const after=query('select version,name from supabase_migrations.schema_migrations order by version');const added=after.filter(r=>!before.some(b=>b.version===r.version));if(added.some(r=>!exact.some(([v])=>v===r.version))||before.some(b=>!after.some(r=>r.version===b.version&&r.name===b.name)))throw Error('Unrelated migration history changed');
 for(const r of pending){const saved=query("select statements from supabase_migrations.schema_migrations where version='"+r.version+"'");if(saved.length!==1||!saved[0].statements.includes(r.sql))throw Error('Post-application source mismatch');}
 const final=query("select position('submitted_sos' in pg_get_functiondef('public.reserve_rescue_route(uuid,text,boolean)'::regprocedure))>0 as submitted_target");
 if(final[0]?.submitted_target!==true)throw Error('Final submitted-SOS target not confirmed');
 console.log(JSON.stringify({applied:added,unrelatedHistoryPreserved:true,atomic:true,submittedTargetConfirmed:true}));
}catch(error){console.error(error.stderr?.toString()||error.message);process.exitCode=1;}
