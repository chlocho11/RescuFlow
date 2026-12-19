import { firebase } from '../firebase-access/firebase.ts';
import { createHandler } from './handler.mjs';
import { prepareSnapshot } from './prepare.mjs';
import { collectSnapshot } from './collect.mjs';
import water from './water-catalog.json' with { type: 'json' };
import rainfall from './rainfall-catalog.json' with { type: 'json' };
const base = Deno.env.get('SUPABASE_URL') || '';
const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
async function service(path: string, body?: unknown) {
 const response = await fetch(`${base}/rest/v1/${path}`, {method:body === undefined?'GET':'POST', headers:{apikey:secret,Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});
 if (!response.ok) { if(response.status===409)throw Object.assign(new Error('Preview expired or published readings changed. Prepare a fresh preview.'),{status:409}); if(response.status===429)throw Object.assign(new Error('Please wait before preparing another snapshot.'),{status:429}); throw new Error('Trusted monitoring command failed'); }
 return await response.json();
}
const origins=(Deno.env.get('ALLOWED_ORIGINS')||'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174').split(',').map(value=>value.trim()).filter(Boolean);
export default { fetch: createHandler({
 verify:firebase.verify,lookup:firebase.lookup,
 isReviewer:async(uid:string)=>{const rows=await service(`sos_reviewers?firebase_uid=eq.${encodeURIComponent(uid)}&select=uid:firebase_uid&limit=1`);return Array.isArray(rows)&&rows.length===1&&rows[0].uid===uid;},
 claim:async(uid:string,kind:string)=>{await service('rpc/claim_monitoring_capture',{p_uid:uid,p_kind:kind});},
 previous:async(kind:string)=>(await service('rpc/get_monitoring_snapshot',{p_kind:kind}))?.payload??null,
 collect:(kind:string)=>collectSnapshot(kind,{water,rainfall}),
 prepare:(kind:string,payload:unknown,previous:unknown,options:{complete:boolean})=>prepareSnapshot(kind,payload,{water,rainfall,previous,...options}),
 stage:(args:unknown)=>service('rpc/stage_monitoring_snapshot',args),
 publish:(args:unknown)=>service('rpc/publish_monitoring_snapshot',args),
},origins) };
