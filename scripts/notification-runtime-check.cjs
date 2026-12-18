const {execFileSync}=require('node:child_process');
const {executable,base,serverKey}=require('../supabase/scripts/cloud.cjs');
const {createHash}=require('node:crypto'); const fs=require('node:fs');
async function main(){
 const cli=executable();
 const sql=`select 'sender_schedule' as section,coalesce(jsonb_agg(jsonb_build_object('jobname',jobname,'schedule',schedule,'active',active)),'[]'::jsonb) as result from cron.job where command like '%citizen-push%'
 union all select 'notification_counts',jsonb_build_object('events',(select count(*) from public.app_notification_events),'deliveries',(select count(*) from public.app_notification_deliveries),'observations',(select count(*) from public.monitoring_station_observations),'catalogue',(select count(*) from public.monitoring_station_catalogue),'towns',(select count(*) from public.monitoring_towns));`;
 const metadata=JSON.parse(execFileSync(cli,['db','query','--remote=hakzfybequdjnkczexhy','--read-only',sql,'--output=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}));
 console.log(JSON.stringify({metadata:metadata.rows}));
 const secrets=JSON.parse(execFileSync(cli,['secrets','list','--remote=hakzfybequdjnkczexhy','--output=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000}));
 const setting=secrets.find(row=>row.name==='APP_NOTIFICATION_PUSH_ENABLED');
 console.log(JSON.stringify({sharedSenderEnabled:(setting?.value??setting?.digest)===createHash('sha256').update('true').digest('hex')}));
 let publicKey;
 for(const file of ['user-web/.env','user-web/.env.local'])if(fs.existsSync(file)){
  const match=fs.readFileSync(file,'utf8').match(/^VITE_SUPABASE_PUBLISHABLE_KEY\s*=\s*(.+)$/m);if(match)publicKey=match[1].trim().replace(/^['"]|['"]$/g,'');
 }
 if(!publicKey)throw Error('Public client key missing.');
 for(const route of ['/rest/v1/app_notification_events?select=notification_id&limit=0','/rest/v1/app_notification_deliveries?select=notification_delivery_id&limit=0']){
  const response=await fetch(`${base}${route}`,{headers:{apikey:publicKey},signal:AbortSignal.timeout(15000)});
  console.log(JSON.stringify({anonymousTable:route.split('?')[0],status:response.status,denied:[401,403].includes(response.status)}));
  if(![401,403].includes(response.status))throw Error('Private notification table was not denied.');
 }
 const rpc=await fetch(`${base}/rest/v1/rpc/list_app_notifications`,{method:'POST',headers:{apikey:publicKey,'Content-Type':'application/json'},body:JSON.stringify({p_uid:'TESTONLY-anonymous-notification-check',p_limit:1}),signal:AbortSignal.timeout(15000)});
 console.log(JSON.stringify({anonymousFeed:rpc.status,denied:[401,403].includes(rpc.status)}));
 if(![401,403].includes(rpc.status))throw Error('Anonymous notification feed was not denied.');
 // Server-only method existence read: use no write RPC or queued send here.
 const response=await fetch(`${base}/rest/v1/app_notification_events?select=notification_id&limit=0`,{headers:{apikey:serverKey()},signal:AbortSignal.timeout(15000)});
 console.log(JSON.stringify({serviceMetadataRead:response.status}));
 if(!response.ok)throw Error('Trusted notification table read unavailable.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
