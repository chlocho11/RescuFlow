// Read-only origin and Firebase Auth metadata checks. Never print credentials.
const path = require('node:path');
const { base } = require('../supabase/scripts/cloud.cjs');
async function main() {
 const origin='https://rescuflow.web.app';
 for(const name of ['firebase-access','registration']) {
  const response=await fetch(`${base}/functions/v1/${name}`,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,apikey,content-type'},signal:AbortSignal.timeout(15000)});
  console.log(JSON.stringify({boundary:name,status:response.status,allowedOrigin:response.headers.get('access-control-allow-origin')}));
 }
 const auth = require(path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib/auth.js'));
 const account=auth.getGlobalDefaultAccount();
 const token=await auth.getAccessToken(account.tokens.refresh_token,['https://www.googleapis.com/auth/cloud-platform']);
 const response=await fetch('https://identitytoolkit.googleapis.com/admin/v2/projects/rescuflow/config',{headers:{Authorization:`Bearer ${token.access_token}`},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error(`Firebase Auth domain inventory unavailable (${response.status})`);
 const config=await response.json(); console.log(JSON.stringify({boundary:'firebase-auth',authorizedDomains:config.authorizedDomains}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
