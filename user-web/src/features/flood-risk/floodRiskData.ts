import type {LocalFloodRisk,RiskMeasurement} from '../../../../supabase/functions/_shared/localFloodRisk';
export type {LocalFloodRisk} from '../../../../supabase/functions/_shared/localFloodRisk';
export type FloodRiskSource=(area:string,signal:AbortSignal)=>Promise<LocalFloodRisk>;
const object=(value:unknown):Record<string,unknown>|null=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
const text=(value:unknown,max=160):value is string=>typeof value==='string'&&value.length>0&&value.length<=max&&!/[\u0000-\u001f]/.test(value);
const identifier=(value:unknown):value is string=>text(value,200)&&/^[\w-]+$/.test(value);
function measurement(value:unknown,kind:'rainfall'|'water',now:number):RiskMeasurement|null {
 if(value===null)return null;
 const item=object(value),at=typeof item?.observedAt==='string'?Date.parse(item.observedAt):NaN;
 if(!item||!identifier(item.stationId)||typeof item.value!=='number'||!Number.isFinite(item.value)||(kind==='rainfall'&&item.value<0)||!Number.isFinite(at)||at>now||now-at>=1800000)throw Error('Invalid risk reading');
 return {stationId:item.stationId,value:item.value,observedAt:item.observedAt as string};
}
/** Accept only the trusted contract. Never derive a fallback risk in the browser. */
export function parseLocalFloodRisk(value:unknown,area:string,now=Date.now()):LocalFloodRisk {
 const row=object(value),coverage=object(row?.coverage);
 if(!row||row.area!==area||!['high','moderate','low','unavailable'].includes(String(row.level))||row.ruleVersion!=='local-risk-v1'||row.originKind!=='townCentre'||!text(row.inputFingerprint,256)||!text(row.reasonCode,100)||!coverage||typeof coverage.rainfall!=='boolean'||typeof coverage.water!=='boolean'||!Array.isArray(row.triggerGaugeIds)||row.triggerGaugeIds.length>500||!row.triggerGaugeIds.every(identifier)||new Set(row.triggerGaugeIds).size!==row.triggerGaugeIds.length)throw Error('Invalid risk result');
 if(row.distanceKm!==null&&(typeof row.distanceKm!=='number'||!Number.isFinite(row.distanceKm)||row.distanceKm<0||row.distanceKm>20000||!row.triggerGaugeIds.length))throw Error('Invalid risk distance');
 const at=row.observedAt===null?null:typeof row.observedAt==='string'?Date.parse(row.observedAt):NaN;
 const until=row.validUntil===null?null:typeof row.validUntil==='string'?Date.parse(row.validUntil):NaN;
 if(at!==null&&(!Number.isFinite(at)||at>now)||until!==null&&!Number.isFinite(until))throw Error('Invalid risk time');
 if(row.level!=='unavailable'&&(at===null||now-at>=1800000||until===null||until<=now||until<=at))throw Error('Expired risk result');
 if(row.level==='low'&&(!coverage.rainfall||!coverage.water))throw Error('Insufficient low-risk evidence');
 const rainfall=measurement(row.rainfall,'rainfall',now),water=measurement(row.water,'water',now);
 return {...row,rainfall,water} as LocalFloodRisk;
}
export const loadLocalFloodRisk:FloodRiskSource=async(area,signal)=>{
 const base=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
 if(!base||!key)throw Error('Risk source unavailable');
 const url=new URL('/rest/v1/rpc/get_local_flood_risk',base);if(url.protocol!=='https:')throw Error('Invalid risk source');
 const response=await fetch(url.href,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_area:area}),cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])});
 if(!response.ok||Number(response.headers.get('content-length'))>32768)throw Error('Risk source unavailable');
 const raw=await response.text();if(raw.length>32768)throw Error('Invalid risk result');
 return parseLocalFloodRisk(JSON.parse(raw),area);
};
