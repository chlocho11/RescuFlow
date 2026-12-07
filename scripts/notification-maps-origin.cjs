// Adds exact Hosting referrers to the configured Maps browser key only.
const path=require('node:path'); const fs=require('node:fs');
async function main(){
 if(process.argv[2]!=='--confirm-rescuflow')throw Error('Explicit project confirmation required.');
 let configured;
 for(const file of ['.env','.env.local','.env.production','.env.production.local']){
  const full=path.resolve('user-web',file);if(!fs.existsSync(full))continue;
  const match=fs.readFileSync(full,'utf8').match(/^VITE_GOOGLE_MAPS_API_KEY\s*=\s*(.+)$/m);
  if(match)configured=match[1].trim().replace(/^['"]|['"]$/g,'');
 }
 if(!configured)throw Error('Configured Maps browser key missing.');
 const auth=require(path.join(process.env.APPDATA,'npm/node_modules/firebase-tools/lib/auth.js'));
 const account=auth.getGlobalDefaultAccount();const token=await auth.getAccessToken(account.tokens.refresh_token,['https://www.googleapis.com/auth/cloud-platform']);
 const headers={Authorization:`Bearer ${token.access_token}`,'Content-Type':'application/json'};
 async function request(route,options={}){const r=await fetch(`https://apikeys.googleapis.com/v2/${route}`,{...options,headers,signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`Maps restriction operation failed (${r.status})`);return r.json();}
 const {keys}=await request('projects/228422192839/locations/global/keys');
 let selected;
 for(const key of keys||[]){if(!key.restrictions?.apiTargets?.some(item=>item.service==='maps-backend.googleapis.com'))continue;
  const secret=await request(`${key.name}/keyString`);if(secret.keyString===configured)selected=key;
 }
 if(!selected)throw Error('No matching restricted Maps browser key found; nothing changed.');
 const prior=selected.restrictions?.browserKeyRestrictions?.allowedReferrers;
 if(!Array.isArray(prior)||!prior.length)throw Error('Maps key does not have an existing browser referrer restriction; review required.');
 const allowed=[...new Set([...prior,'https://rescuflow.web.app/*','https://rescuflow.firebaseapp.com/*'])];
 if(allowed.length!==prior.length){
  const operation=await request(`${selected.name}?updateMask=restrictions.browserKeyRestrictions`,{method:'PATCH',body:JSON.stringify({name:selected.name,etag:selected.etag,restrictions:{browserKeyRestrictions:{allowedReferrers:allowed}}})});
  for(let tries=0;operation.name&&tries<15;tries++){
   const status=await request(operation.name);if(status.error)throw Error('Maps restriction update was rejected.');if(status.done)break;
   if(tries===14)throw Error('Maps update still pending; verify operation before retrying.');
   await new Promise(resolve=>setTimeout(resolve,2000));
  }
 }
 const confirmed=await request(selected.name);
 const referrers=confirmed.restrictions?.browserKeyRestrictions?.allowedReferrers||[];
 if(!allowed.every(value=>referrers.includes(value)))throw Error('Maps origin update not confirmed.');
 console.log(JSON.stringify({mapsReferrers:referrers,apiTargets:confirmed.restrictions?.apiTargets,configuredKeyMatched:true}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
