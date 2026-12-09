import { readFile, writeFile, readdir, mkdir, rename } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { collectShelters } from './jkm-shelters-manual.mjs';

const baseFile = new URL('../user-web/public/data/jkm-shelters.json',import.meta.url);
const directory = new URL('./.pps-snapshots/',import.meta.url);
import { validPoint, validatePpsSnapshot, recommendPps } from '../user-web/src/features/pps/ppsRanking.mjs';
export { recommendPps } from '../user-web/src/features/pps/ppsRanking.mjs';

export function createPpsRefresh({collector=collectShelters,writeSnapshot,now=Date.now,cooldownMs=15*60000}) {
  let pending,last=-Infinity,result;
  return ()=>{
    if(pending)return pending;
    if(now()-last<cooldownMs)return Promise.resolve(result);
    last=now();
    pending=(async()=>{
      try {
        const deadline=AbortSignal.timeout(60000);
        const snapshot=validatePpsSnapshot(await collector({fetcher:(url,options={})=>{
          deadline.throwIfAborted();return fetch(url,{...options,signal:options.signal?AbortSignal.any([deadline,options.signal]):deadline});
        }}));
        await writeSnapshot(snapshot);result={ok:true,retrievedAt:snapshot.retrievedAt,count:snapshot.shelters.length};
      }catch{result={ok:false};}
      return result;
    })().finally(()=>{pending=undefined;});
    return pending;
  };
}
export const ppsStorage={
  async readSnapshot(){
    const names=await readdir(directory).catch(e=>{if(e.code==='ENOENT')return [];throw e;});
    for(const name of names.filter(n=>/^\d{13}-[0-9a-f-]{36}\.json$/.test(n)).sort().reverse()) {
      try{return validatePpsSnapshot(JSON.parse(await readFile(new URL(name,directory),'utf8')));}catch{/* retain last validated generation */}
    }
    return validatePpsSnapshot(JSON.parse(await readFile(baseFile,'utf8')));
  },
  async writeSnapshot(snapshot){
    validatePpsSnapshot(snapshot);await mkdir(directory,{recursive:true});
    const name=`${Date.now()}-${randomUUID()}.json`,temp=new URL(name+'.tmp',directory);
    await writeFile(temp,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});
    await rename(temp,new URL(name,directory));
  },
};

// Exact origin and bounded public inputs only. No browser-to-provider connection.
export function ppsPlugin({storage=ppsStorage,explain,explanationStorage,refresh=createPpsRefresh({writeSnapshot:storage.writeSnapshot})}={}) {
  const cache=new Map();
  return {name:'rescuflow-pps',
    async generateBundle(){try{this.emitFile({type:'asset',fileName:'data/jkm-shelters.json',source:JSON.stringify(await storage.readSnapshot(),null,2)+'\n'});}catch{this.warn('Latest PPS snapshot unavailable; keeping saved file.');}},
    configureServer(server){server.middlewares.use(async(req,res,next)=>{
      const route=req.url?.split('?')[0];
      if(!['/api/pps/refresh','/api/pps/recommend','/data/jkm-shelters.json'].includes(route))return next();
      const send=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value));};
      try {
        const host=new URL('http://'+req.headers.host);
        if(!['localhost','127.0.0.1','[::1]'].includes(host.hostname)||(req.headers.origin&&new URL(req.headers.origin).host!==host.host))return send(403,{ok:false});
        if(route==='/data/jkm-shelters.json')return req.method==='GET'?send(200,await storage.readSnapshot()):send(405,{ok:false});
        if(req.method!=='POST')return send(405,{ok:false});
        if(Number(req.headers['content-length']||0)>1024||req.headers['transfer-encoding'])return send(413,{ok:false});
        if(route==='/api/pps/refresh') {const value=await refresh();return send(value.ok?200:503,value);}
        if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(415,{ok:false});
        let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>1024)return send(413,{ok:false});}
        let point;try{point=JSON.parse(body).point;}catch{return send(400,{ok:false});}
        if(!validPoint(point))return send(400,{ok:false});
        const result=recommendPps(await storage.readSnapshot(),point);
        // Exact location stays in this local request, not in the model input or disk.
        const input=result.options.map(({id,occupancyPercent},index)=>({id,rank:index+1,occupancyPercent}));
        const key='pps-nearest-v2:'+JSON.stringify(input);
        if(explain&&input.length){
          let reasons;
          let request=cache.get(key);
          if(!request){request=Promise.resolve().then(async()=>{
            const saved=await explanationStorage?.read(key);
            if(saved)return saved;
            const output=await explain(input);
            await explanationStorage?.write(key,output);
            return output;
          });if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,request);}
          try{reasons=await request;}catch{/* no automatic paid retries; factual suggestions remain available */}
          const phrases={nearest:'Nearest listed PPS.',nearby:'Another nearby PPS.',lower_occupancy:'Lower reported occupancy.',filling:'Reported occupancy is above 75%.',at_capacity:'Reported at capacity; confirm arrangements before travelling.',unknown:'Occupancy has not been reported.'};
          const allowed=s=>[s===result.options[0]?'nearest':'nearby',s.occupancyPercent===null?'unknown':s.occupancyPercent>=100?'at_capacity':s.occupancyPercent>=75?'filling':'lower_occupancy'];
          if(Array.isArray(reasons)&&reasons.length===input.length&&reasons.every((r,i)=>r.id===input[i].id&&Array.isArray(r.reason_codes)&&r.reason_codes.length>0&&r.reason_codes.length<=2&&r.reason_codes.every(c=>allowed(result.options[i]).includes(c)))) {
            result.mode='ai';result.options=result.options.map((s,i)=>({...s,reason:reasons[i].reason_codes.map(c=>phrases[c]).join(' ')}));
          }
        }
        return send(200,result);
      }catch{return send(503,{ok:false});}
    });},
  };
}

export function configuredPpsExplanation(env=process.env){
  // New feature has a separate activation switch; finding an SOS key is not approval.
  if(env===process.env){try {env={...JSON.parse(readFileSync(new URL('./.pps-snapshots/.env.pps-connection',import.meta.url),'utf8')),...env};}catch{/* optional private local connection */}}
  if(env.PPS_AI_SERVICE_ENABLED!=='true'||!env.PPS_AI_SERVICE_TOKEN)return undefined;
  let url;try{url=new URL(env.PPS_AI_SERVICE_URL||'http://127.0.0.1:8000');}catch{return undefined;}
  if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||url.protocol!=='http:')return undefined;
  return async options=>{
    const response=await fetch(new URL('/v1/explain-pps',url),{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${env.PPS_AI_SERVICE_TOKEN}`},
      body:JSON.stringify({options}),signal:AbortSignal.timeout(35000),redirect:'error'});
    if(!response.ok)throw Error('PPS explanation unavailable');
    return (await response.json()).reasons;
  };
}

export const ppsExplanationStorage={
  async read(key){
    const name='ai-'+createHash('sha256').update(key).digest('hex')+'.json';
    try{const value=JSON.parse(await readFile(new URL(name,directory),'utf8'));return value.key===key?value.reasons:undefined;}catch{return undefined;}
  },
  async write(key,reasons){
    await mkdir(directory,{recursive:true});
    const name='ai-'+createHash('sha256').update(key).digest('hex')+'.json';
    await writeFile(new URL(name,directory),JSON.stringify({key,reasons})+'\n',{flag:'wx'}).catch(error=>{if(error.code!=='EEXIST')throw error;});
  },
};
