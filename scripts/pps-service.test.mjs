import test from 'node:test';
import assert from 'node:assert/strict';
import { recommendPps, createPpsRefresh, ppsPlugin, configuredPpsExplanation } from './pps-service.mjs';

const shelter = (id, lat, occupancyPercent = 10, active = true) => ({ id, state:'SEL', name:`PPS ${id}`, district:'Klang', mukim:'Meru', lat, lng:101.4, occupancyPercent, active, disaster:'Banjir', sourceUpdatedAt:'2026-12-01T16:00:00+08:00' });
const snapshot = shelters => ({ schemaVersion:1, retrievedAt:'2026-12-01T08:00:00Z', regions:[{state:'SEL'},{state:'WLH'}], shelters });
test('uses all supported PPS but returns only the nearest, with grounded capacity context', () => {
  const result = recommendPps(snapshot([shelter('far',3.7),shelter('close',3.001),shelter('middle',3.1,110),shelter('closed',3.0001,0,false),shelter('fourth',3.2,null)]),{lat:3,lng:101.4});
  assert.deepEqual(result.options.map(x=>x.id),['jkm-SEL-close']);
  assert.equal(recommendPps(snapshot([shelter('full',3,110)]),{lat:3,lng:101.4}).options[0].capacity,'At capacity');
  assert.equal(recommendPps(snapshot([shelter('unknown',3,null)]),{lat:3,lng:101.4}).options[0].capacity,'Occupancy unavailable');
  assert.ok(!JSON.stringify(result).includes('beds available'));
});
test('rejects missing, duplicate or invalid shelter positions and never invents options', () => {
  assert.throws(()=>recommendPps(snapshot([]),{lat:999,lng:101}));
  assert.throws(()=>recommendPps(snapshot([shelter('one',3),shelter('one',3.1)]),{lat:3,lng:101}));
  assert.deepEqual(recommendPps(snapshot([]),{lat:3,lng:101}).options,[]);
});
test('refresh is deduplicated and cooldown never recollects; a failure keeps the old snapshot', async () => {
  let collect=0, write=0, release;
  const refresh=createPpsRefresh({collector:async()=>{collect++;await new Promise(r=>release=r);return snapshot([]);},writeSnapshot:async()=>{write++;},now:()=>1000});
  const a=refresh(),b=refresh(); await Promise.resolve(); release();
  assert.deepEqual(await a,await b);assert.equal(collect,1);assert.equal(write,1);
  await refresh();assert.equal(collect,1);
  const fail=createPpsRefresh({collector:async()=>{throw Error('network');},writeSnapshot:async()=>{write++;}});
  assert.equal((await fail()).ok,false);assert.equal(write,1);
});

const request = () => ({url:'/api/pps/recommend',method:'POST',headers:{host:'127.0.0.1:5173','content-type':'application/json'},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({point:{lat:3,lng:101.4}}));}});
const response = () => ({statusCode:0,setHeader(){},end(text){this.value=JSON.parse(text);}});
test('validates model reason codes and deduplicates explanations without exposing coordinates',async()=>{
 let middleware,calls=0;
 const plugin=ppsPlugin({storage:{readSnapshot:async()=>snapshot([shelter('1',3.001)])},explain:async input=>{
  calls++;assert.equal('position' in input[0],false);assert.equal('distanceKm' in input[0],false);return [{id:'jkm-SEL-1',reason_codes:['nearest','lower_occupancy']}];
 }});
 plugin.configureServer({middlewares:{use:fn=>middleware=fn}});
 const a=response(),b=response();await Promise.all([middleware(request(),a,()=>{}),middleware(request(),b,()=>{})]);
 assert.equal(calls,1);assert.equal(a.value.mode,'ai');assert.equal(b.value.options[0].reason,'Nearest listed PPS. Lower reported occupancy.');
});
test('invalid model facts fall back to deterministic explanation and paid integration is disabled by default',async()=>{
 let middleware;
 ppsPlugin({storage:{readSnapshot:async()=>snapshot([shelter('1',3.001,110)])},explain:async()=>[{id:'jkm-SEL-1',reason_codes:['lower_occupancy']}]}).configureServer({middlewares:{use:fn=>middleware=fn}});
 const res=response();await middleware(request(),res,()=>{});
 assert.equal(res.value.mode,'rules');assert.match(res.value.options[0].reason,/at capacity/);
 assert.equal(configuredPpsExplanation({AI_PROVIDER_ENABLED:'true'}),undefined);
 const blocked=response();const req=request();req.headers.origin='https://other.example';await middleware(req,blocked,()=>{});assert.equal(blocked.statusCode,403);
});

test('reuses a saved explanation across server restarts without another provider attempt',async()=>{
 let middleware;
 ppsPlugin({storage:{readSnapshot:async()=>snapshot([shelter('1',3.001)])},
  explain:()=>assert.fail('cached result must not spend again'),
  explanationStorage:{read:async()=>[{id:'jkm-SEL-1',reason_codes:['nearest','lower_occupancy']}],write:()=>assert.fail('must not rewrite')},
 }).configureServer({middlewares:{use:fn=>middleware=fn}});
 const res=response();await middleware(request(),res,()=>{});assert.equal(res.value.mode,'ai');
});
