const fs=require('node:fs');const path=require('node:path');const {createHash}=require('node:crypto');
const site='https://rescuflow.web.app';
async function main(){
 const results=[];
 async function get(route){const response=await fetch(`${site}${route}`,{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error(`Hosted ${route} unavailable (${response.status})`);return response;}
 for(const [route,file] of [['/','index.html'],['/settings','index.html'],['/admin/sos','admin/index.html']]){
  const response=await get(route),html=await response.text(),expected=fs.readFileSync(path.join('.hosting-site',file),'utf8');
  const matches=html===expected;if(!matches)throw Error(`Hosted ${route} does not match the assembled build.`);
  const cache=response.headers.get('cache-control')||'';if(!/no-cache|no-store/.test(cache))throw Error('SPA document cache not revalidated.');
  const assets=[...html.matchAll(/(?:src|href)="(\/[^\"]*\/assets\/[^\"]+|\/assets\/[^\"]+)"/g)].map(match=>match[1]);
  for(const asset of assets){const resource=await get(asset);if(!resource.headers.get('cache-control')?.includes('immutable'))throw Error('Hashed asset cache not immutable.');}
  results.push({route,status:response.status,matchesBuild:matches,assetsChecked:assets.length,cache});
 }
 const worker=await get('/citizen-push-worker.js');const bytes=Buffer.from(await worker.arrayBuffer());
 const expected=fs.readFileSync('.hosting-site/citizen-push-worker.js');
 if(!bytes.equals(expected)||worker.headers.get('service-worker-allowed')!=='/'||!worker.headers.get('cache-control')?.includes('no-store'))throw Error('Hosted root worker mismatch.');
 const manifest=await get('/manifest.webmanifest');const data=await manifest.json();if(data.scope!=='/'||data.display!=='standalone')throw Error('Invalid installed-app manifest.');
 for(const icon of [...data.icons,{src:'/app-icons/apple-touch-icon.png',sizes:'180x180'}]){
  const response=await get(icon.src),buffer=Buffer.from(await response.arrayBuffer());const size=Number(icon.sizes.split('x')[0]);
  if(buffer.subarray(1,4).toString()!=='PNG'||buffer.readUInt32BE(16)!==size||buffer.readUInt32BE(20)!==size)throw Error('Hosted icon mismatch.');
 }
 console.log(JSON.stringify({site,pages:results,worker:{matchesBuild:true,sha256:createHash('sha256').update(bytes).digest('hex'),rootScope:true,noStore:true},manifest:{name:data.name,scope:data.scope,display:data.display,iconsVerified:true}}));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
