// Apply only the exact owner-approved flood-risk prerequisites. Never uses db push.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');const {createHash}=require('node:crypto');
const {executable}=require('../supabase/scripts/cloud.cjs');
const project='hakzfybequdjnkczexhy';
const exact=[['202612090001','monitoring_alert_grouping'],['202612160002','local_flood_risk']];
const cli=executable();
function query(sql){return JSON.parse(execFileSync(cli,['db','query','--remote='+project,'--read-only',sql,'--output=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000})).rows;}
function history(){return query('select version,name from supabase_migrations.schema_migrations order by version');}
function apply(batch){const directory=fs.mkdtempSync(path.join(os.tmpdir(),'rescuflow-local-risk-'));const file=path.join(directory,'migration.sql');try{fs.writeFileSync(file,batch,{encoding:'utf8',flag:'wx'});execFileSync(cli,['db','query','--remote='+project,'--file',file,'--yes'],{stdio:['ignore','pipe','pipe'],timeout:90000,maxBuffer:2097152});}finally{fs.unlinkSync(file);fs.rmdirSync(directory);}}
try{
 const before=history();if(!['202612070003','202611090003'].every(version=>before.some(row=>row.version===version)))throw Error('Required published-monitoring or forecast-cache prerequisite is missing.');
 const activate=process.argv[2]==='--confirm-rescuflow';
 for(const [version,name] of exact){const file='supabase/migrations/'+version+'_'+name+'.sql';const sql=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const committed=execFileSync('git',['show','HEAD:'+file],{encoding:'utf8'}).replace(/\r\n/g,'\n');
 if(sql!==committed||!/^begin;/i.test(sql)||!/commit;\s*$/i.test(sql))throw Error('Migration is uncommitted or not transactional.');
 const prior=query("select name,statements from supabase_migrations.schema_migrations where version='"+version+"'");
 if(prior.length){if(prior.length!==1||prior[0].name!==name||!prior[0].statements?.some(s=>s.replace(/\r\n/g,'\n')===sql))throw Error('Existing migration source differs: '+version);console.log(JSON.stringify({version,alreadyApplied:true}));continue;}
 console.log(JSON.stringify({version,name,sha256:createHash('sha256').update(sql).digest('hex'),action:activate?'apply':'pending'}));if(!activate)continue;
 const delimiter='$rescuflow_local_risk_source$';if(sql.includes(delimiter))throw Error('Unexpected delimiter');
 const record="insert into supabase_migrations.schema_migrations(version,name,statements) values('"+version+"','"+name+"',array["+delimiter+sql+delimiter+"]);";
 const batch=sql.replace(/^begin;/,"begin;\nset local lock_timeout='5s';\nset local statement_timeout='60s';").replace(/commit;\s*$/i,()=>record+'\ncommit;\n');apply(batch);
 const saved=query("select name,statements from supabase_migrations.schema_migrations where version='"+version+"'");if(saved.length!==1||saved[0].name!==name||!saved[0].statements.includes(sql))throw Error('Post-application source verification failed.');
 }
 const after=history();const added=after.filter(row=>!before.some(old=>old.version===row.version));const missing=before.filter(row=>!after.some(now=>now.version===row.version&&now.name===row.name));if(missing.length||added.some(row=>!exact.some(([version])=>version===row.version)))throw Error('Unexpected migration history change');console.log(JSON.stringify({mode:activate?'applied':'audit',added,unrelatedHistoryPreserved:true}));
}catch(error){console.error(error.stderr?.toString()||error.message);process.exitCode=1;}
