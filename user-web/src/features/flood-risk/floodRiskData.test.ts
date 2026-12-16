import {afterEach,expect,it,vi} from 'vitest';
import {loadLocalFloodRisk,parseLocalFloodRisk} from './floodRiskData';
const now=Date.parse('2026-12-16T03:00:00Z');
const result=()=>({area:'Subang Jaya',level:'high',ruleVersion:'local-risk-v1',inputFingerprint:'test-fingerprint',triggerGaugeIds:['jps-27877'],reasonCode:'water_danger',observedAt:new Date(now-60000).toISOString(),validUntil:new Date(now+60000).toISOString(),originKind:'townCentre',distanceKm:3.184,coverage:{rainfall:true,water:true},rainfall:null,water:{stationId:'jps-27877',value:14,observedAt:new Date(now-60000).toISOString()}});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.useRealTimers();});
it('accepts a current server result and preserves actual distance',()=>{expect(parseLocalFloodRisk(result(),'Subang Jaya',now)).toMatchObject({level:'high',distanceKm:3.184});});
it.each([{area:'Puchong'},{ruleVersion:'unknown'},{originKind:'gps'},{distanceKm:-1},{distanceKm:Infinity},{validUntil:new Date(now).toISOString()},{observedAt:new Date(now+1).toISOString()},{observedAt:new Date(now-1800000).toISOString()},{water:{stationId:'jps-27877',value:NaN,observedAt:new Date(now-60000).toISOString()}}])('rejects mismatched, invalid or expired result %j',change=>{expect(()=>parseLocalFloodRisk({...result(),...change},'Subang Jaya',now)).toThrow();});
it('does not present an unsupported town as low risk',()=>{expect(()=>parseLocalFloodRisk({...result(),level:'low',coverage:{rainfall:false,water:false}},'Subang Jaya',now)).toThrow();});
it('loads only the public RPC with selected area and no identity/private fields',async()=>{
 vi.stubEnv('VITE_SUPABASE_URL','https://monitoring.example.test');vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY','public-test');vi.setSystemTime(now);
 const fetcher=vi.fn(async(_url:RequestInfo|URL,_init?:RequestInit)=>Response.json(result()));vi.stubGlobal('fetch',fetcher);
 const loaded=await loadLocalFloodRisk('Subang Jaya',new AbortController().signal);
 expect(loaded.level).toBe('high');expect(fetcher.mock.calls[0][0]).toContain('/rest/v1/rpc/get_local_flood_risk');expect(fetcher.mock.calls[0][1]?.body).toBe(JSON.stringify({p_area:'Subang Jaya'}));vi.useRealTimers();
});
