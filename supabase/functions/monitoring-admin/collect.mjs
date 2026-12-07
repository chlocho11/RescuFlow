import {parseStationHistory} from './water-parser.mjs';
import {parseRainfallTable} from './rainfall-parser.mjs';
import {parseDashboard,joinShelters} from './pps-parser.mjs';
const waterUrl='https://publicinfobanjir.water.gov.my/wp-content/themes/enlighten/query/getwaterlevellast7dayslead.php';
const rainUrl='https://publicinfobanjir.water.gov.my/wp-content/themes/shapely/agency/searchresultrainfall.php';
const base='https://infobencanajkmv2.jkm.gov.my/';
const regions=[{state:'SEL',code:'10',name:'Selangor'},{state:'WLH',code:'14',name:'Kuala Lumpur'}];
const norm=v=>String(v).toLowerCase().replace(/[^a-z0-9]/g,'');
export async function collectSnapshot(kind,{water=[],rainfall=[],fetcher=fetch,now=Date.now,deadlineMs=45000,requestMs}={}){
 const deadline=Date.now()+deadlineMs;
 async function request(url,json=true){
  if(!['publicinfobanjir.water.gov.my','infobencanajkmv2.jkm.gov.my'].includes(url.hostname)||url.protocol!=='https:')throw Error('Unapproved source');
  const remaining=Math.min(requestMs??(kind==='pps'?20000:8000),deadline-Date.now());if(remaining<=0)throw Error('Capture deadline exceeded');
  const controller=new AbortController();let timer;
  try{return await Promise.race([(async()=>{const response=await fetcher(url,{signal:controller.signal,redirect:'error',headers:{'User-Agent':'RescuFlow/1.0 (manual flood monitoring)','Accept':json?'application/json':'text/html'}});if(!response.ok)throw Object.assign(Error('Source unavailable'),{sourceCode:`HTTP ${response.status}`});
   if(Number(response.headers.get('content-length'))>4000000)throw Error('Source too large');
   const reader=response.body?.getReader();let size=0;const chunks=[];if(reader)while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>4000000){await reader.cancel();throw Error('Source too large');}chunks.push(part.value);}
   const buffer=new Uint8Array(size);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}const text=new TextDecoder().decode(buffer);return json?JSON.parse(text):text;
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Capture deadline exceeded'));},remaining);})]);}catch(error){error.sourceCode??=/certificat|issuer|tls/i.test(error.message)?'TLS':/deadline|abort/i.test(error.message)?'TIMEOUT':error instanceof SyntaxError?'JSON':'NETWORK_OR_FORMAT';throw error;}finally{clearTimeout(timer);controller.abort();}
 }
 if(kind==='water'){
  const stations=new Array(water.length);let index=0;
  await Promise.all(Array.from({length:Math.min(4,water.length)},async()=>{while(index<water.length){const i=index++;const s=water[i];const retrievedAt=new Date(now()).toISOString();try{
   const url=new URL(waterUrl);url.search=new URLSearchParams({extra:'',station:s.historyKey});
   stations[i]={gaugeId:s.gaugeId,historyKey:s.historyKey,retrievedAt,sourceStatus:'read',...parseStationHistory(s,await request(url),now())};
  }catch(error){const code=error.sourceCode||(/certificat|issuer|tls/i.test(error.message)?'TLS':/deadline|abort/i.test(error.message)?'TIMEOUT':error instanceof SyntaxError?'JSON':'NETWORK_OR_FORMAT');stations[i]={gaugeId:s.gaugeId,historyKey:s.historyKey,retrievedAt,sourceStatus:'unavailable',observedAt:null,levelM:null,thresholds:null,reason:`Source unavailable (${code})`};}}}));
  return {schemaVersion:1,retrievedAt:new Date(now()).toISOString(),stations};
 }
 if(kind==='rainfall'){
  const stations=[];
  for(const state of ['SEL','WLH']){let table;try{const url=new URL(rainUrl);url.search=new URLSearchParams({state,district:'ALL',station:'ALL',loginStatus:'0',language:'1'});table=parseRainfallTable(await request(url,false));}catch{/* Preserve unavailable rows for merge. */}
   for(const s of rainfall.filter(s=>s.state===state)){const row=table?.get(s.historyKey);const matched=row&&row.district===s.district&&[s.name,s.mapName].filter(Boolean).map(norm).includes(norm(row.name))&&(!s.gaugeId||row.gaugeId===s.gaugeId);const observedAt=matched&&row.observedAt&&Date.parse(row.observedAt)<=now()?row.observedAt:null;
    stations.push({state,historyKey:s.historyKey,retrievedAt:new Date(now()).toISOString(),sourceStatus:observedAt?'read':'unavailable',observedAt,oneHourMm:observedAt?row.oneHourMm:null,...(!observedAt?{reason:'Source identity or observation unavailable'}:{})});}
  }return {schemaVersion:1,retrievedAt:new Date(now()).toISOString(),stations};
 }
 if(kind==='pps'){
  const shelters=[],regional=[];
  for(const region of regions){const sourceUrl=`${base}landing/index.php?a=${region.code}&b=1`;const config=parseDashboard(await request(new URL(sourceUrl),false),region);
   if(config.activeCount>0&&(!config.sourceUpdatedAt||Date.parse(config.sourceUpdatedAt)>now()))throw Error('Invalid source update time');
   const map=new URL('api/pusat-buka.php',base);map.search=new URLSearchParams({a:region.code,b:config.b});const table=new URL('api/data-dashboard-table-pps.php',base);table.search=new URLSearchParams({a:region.code,b:config.b,seasonmain_id:config.seasonmainId,seasonnegeri_id:config.seasonnegeriId});
   const [points,rows]=await Promise.all([request(map),request(table)]);shelters.push(...joinShelters(region,config,points,rows));regional.push({state:region.state,sourceUrl,sourceUpdatedAt:config.sourceUpdatedAt});
  }return {schemaVersion:1,retrievedAt:new Date(now()).toISOString(),regions:regional,shelters};
 }
 throw Error('Unknown source kind');
}
