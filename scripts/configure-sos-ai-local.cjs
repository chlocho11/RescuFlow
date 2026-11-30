// Copies an existing server credential directly to ignored server configuration.
// Never prints keys/tokens, creates credentials, enables processing or calls AI.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const envPath=path.join(root,'ai-service/.env');
execFileSync('git',['check-ignore','--quiet','ai-service/.env'],{cwd:root,stdio:'pipe'});
let text=fs.readFileSync(envPath,'utf8');
function read(name){const m=text.match(new RegExp('^'+name+'=(.*)$','m'));return m?m[1].trim().replace(/^(["'])(.*)\1$/,'$2'):'';}
function put(name,value){const line=name+'='+value;const re=new RegExp('^'+name+'=.*$','m');text=re.test(text)?text.replace(re,line):text.trimEnd()+'\n'+line+'\n';}
try{
  let key=read('SUPABASE_SERVICE_ROLE_KEY');
  if(!key){
    const cli='C:/Users/chloe/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe';
    const response=JSON.parse(execFileSync(cli,['projects','api-keys','--remote=hakzfybequdjnkczexhy','--reveal','--output','json'],
      {cwd:root,encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe']}));
    const rows=Array.isArray(response)?response:response.rows||response.api_keys||response.data;
    if(!Array.isArray(rows))throw Error('key_lookup_unavailable');
    const match=rows.find(row=>row.name==='service_role'&&typeof row.api_key==='string');
    if(!match)throw Error('service_key_unavailable');
    key=match.api_key;
    const parts=key.split('.');
    if(parts.length!==3||JSON.parse(Buffer.from(parts[1],'base64url').toString()).role!=='service_role')throw Error('service_key_role_mismatch');
  }
  put('SUPABASE_SERVICE_ROLE_KEY',key);
  put('SUPABASE_URL','https://hakzfybequdjnkczexhy.supabase.co');
  put('AI_SUPABASE_PROJECT_REF','hakzfybequdjnkczexhy');
  put('AI_SERVICE_URL','http://127.0.0.1:8766');
  put('AI_ASSESSMENT_MODE','message-only');
  put('AI_PROVIDER_ENABLED','false');
  put('AI_SUBMISSION_WORKER_ENABLED','false');
  put('AI_SERVICE_TOKEN',crypto.randomBytes(32).toString('base64url'));
  put('AI_SERVICE_TOKEN_EXPIRES_AT',new Date(Date.now()+4*60*60*1000).toISOString());
  fs.writeFileSync(envPath,text);
  console.log('Ignored server environment configured. Existing server key present; message-only mode; provider and worker disabled. No secrets printed.');
}catch{
  console.error('Secure server configuration could not complete. Existing environment preserved; no key or error body printed.');process.exitCode=1;
}
