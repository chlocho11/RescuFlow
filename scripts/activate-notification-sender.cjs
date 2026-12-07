// Updates only non-secret feature/origin settings; existing sender keys stay intact.
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { executable } = require('../supabase/scripts/cloud.cjs');
if(process.argv[2]!=='--confirm-rescuflow')throw Error('Explicit project confirmation required.');
try {
 const cli=executable();
 const secrets=JSON.parse(execFileSync(cli,['secrets','list','--project-ref','hakzfybequdjnkczexhy','--output=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}));
 const existing=secrets.find(item=>item.name==='ALLOWED_ORIGINS');
 const digest=existing?.value ?? existing?.digest;
 const local=['http://localhost:5173','http://127.0.0.1:5173','http://localhost:5174','http://127.0.0.1:5174'];
 function arrangements(items) {return items.length ? items.flatMap((item,index)=>arrangements(items.filter((_,i)=>i!==index)).map(rest=>[item,...rest])) : [[]];}
 const candidates=[];
 for(let mask=1;mask<16;mask++)for(const order of arrangements(local.filter((_,i)=>mask&(1<<i))))for(const separator of [',',', ']) candidates.push(order.join(separator));
 const current=existing ? candidates.find(value=>createHash('sha256').update(value).digest('hex')===digest) : local.join(',');
 if(!current)throw Error('Existing origin setting is not a recognised local-only list; preserve it and review before updating.');
 const origins=[...new Set([...current.split(',').map(value=>value.trim()),...local,'https://rescuflow.web.app','https://rescuflow.firebaseapp.com'])].join(',');
 execFileSync(cli,['secrets','set','--remote=hakzfybequdjnkczexhy',`ALLOWED_ORIGINS=${origins}`,'APP_NOTIFICATION_PUSH_ENABLED=true','--yes'],{stdio:['ignore','pipe','pipe'],timeout:60000});
 console.log(JSON.stringify({updated:['ALLOWED_ORIGINS','APP_NOTIFICATION_PUSH_ENABLED'],origins:origins.split(','),senderKeysPreserved:true}));
}catch(error){console.error(error.message?.startsWith('Existing origin')?error.message:'Sender activation failed; no credentials printed.');process.exitCode=1;}
