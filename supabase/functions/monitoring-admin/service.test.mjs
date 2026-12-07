import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareSnapshot } from './prepare.mjs';
import { createHandler } from './handler.mjs';
const now = Date.parse('2026-12-07T04:00:00Z');
const water = [{ historyKey:'A', gaugeId:'1', name:'Station A', lat:3, lng:101 }];
const row = {historyKey:'A',gaugeId:'1',retrievedAt:new Date(now).toISOString(),sourceStatus:'read',observedAt:'2026-12-07T03:55:00Z',levelM:3,thresholds:{alertM:1,warningM:2,dangerM:3}};
const payload = stations => ({schemaVersion:1,retrievedAt:new Date(now).toISOString(),stations});
const prepare = (input, previous=null) => prepareSnapshot('water',input,{water,rainfall:[],previous,now});
test('canonical rows exclude injected private fields and feed only fresh notification readings',()=>{
 const result=prepare(payload([{...row,rawSos:'private',name:'fake'}]));
 assert.equal(result.payload.stations[0].rawSos,undefined); assert.equal(result.readings[0].stationName,'Station A');
 assert.equal(result.readings[0].stationId,'jps-A'); assert.equal(result.complete,false);
});
test('unknown identities, invalid timestamps and unordered thresholds are rejected',()=>{
 assert.throws(()=>prepare(payload([{...row,historyKey:'BAD'}])));
 assert.throws(()=>prepare(payload([{...row,observedAt:'2026-02-31T03:55:00Z'}])));
 assert.throws(()=>prepare(payload([{...row,thresholds:{alertM:3,warningM:2,dangerM:1}}])));
});
test('failed and older input retain previous observation with its actual times',()=>{
 for(const incoming of [{...row,observedAt:'2026-12-07T02:00:00Z'}]){
 const result=prepare(payload([incoming]),payload([row])); assert.equal(result.payload.stations[0].observedAt,row.observedAt); assert.equal(result.report.retained,1);
 }
});
test('all failed new capture does not stage an empty replacement',()=>{
 assert.throws(()=>prepare(payload([{...row,sourceStatus:'unavailable',observedAt:null,levelM:null,thresholds:null}])));
});
test('stale observations never become fresh notification inputs',()=>{
 assert.equal(prepare(payload([{...row,observedAt:'2026-12-06T03:55:00Z'}])).readings.length,0);
});
const req = body=>new Request('http://localhost',{method:'POST',headers:{authorization:'Bearer test'},body:JSON.stringify(body)});
test('identity, disabled/revoked/verification and reviewer checks happen before any source collection',async()=>{
 for(const user of [{localId:'u',disabled:true,emailVerified:true},{localId:'u',validSince:'2',emailVerified:true},{localId:'u',emailVerified:false}]){
 let captured=false;const handler=createHandler({verify:async()=>({uid:'u',authTime:1}),lookup:async()=>user,isReviewer:async()=>true,claim:async()=>{},collect:async()=>{captured=true;}},[]);
 assert.ok((await handler(req({action:'collect',kind:'water'}))).status>=400); assert.equal(captured,false);
 }
 let captured=false; const handler=createHandler({verify:async()=>({uid:'u',authTime:1}),lookup:async()=>({localId:'u',emailVerified:true}),isReviewer:async()=>false,collect:async()=>{captured=true;}},[]);
 assert.equal((await handler(req({action:'collect',kind:'water'}))).status,403);assert.equal(captured,false);
});
test('body limit and unknown action/identity fields reject without collecting',async()=>{
 const handler=createHandler({},[]);
 assert.equal((await handler(req({action:'collect',kind:'water',uid:'spoof'}))).status,400);
 assert.equal((await handler(req({action:'collect',kind:'water',padding:'x'.repeat(1048576)}))).status,413);
});
test('imports cannot claim complete; stages authoritative identity with prior snapshot',async()=>{
 let args;let captured=false;
 const handler=createHandler({verify:async()=>({uid:'real',authTime:1}),lookup:async()=>({localId:'real',emailVerified:true}),isReviewer:async()=>true,claim:async()=>{},previous:async()=>null,collect:async()=>{captured=true;},prepare:()=>({payload:{},readings:[],report:{},complete:true}),stage:async value=>{args=value;return {id:'draft'};}},[]);
 const response=await handler(req({action:'import',kind:'water',payload:{}})); assert.equal(response.status,200);assert.equal(args.p_uid,'real');assert.equal(args.p_complete,false);assert.equal(captured,false);
});

test('PPS import retains absent entries, strips extra fields, never claims completeness',()=>{
 const sourceUpdatedAt='2026-12-07T03:55:00Z';const sourceUrl='https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1';
 const shelter={id:'1',state:'SEL',name:'Test PPS',district:'Klang',mukim:'',lat:3,lng:101,people:null,families:0,occupancyPercent:null,openedLabel:null,sourceUpdatedAt,sourceUrl,active:true,disaster:'Banjir',privateField:'hidden'};
 const p={schemaVersion:1,retrievedAt:new Date(now).toISOString(),regions:[{state:'SEL',sourceUrl,sourceUpdatedAt},{state:'WLH',sourceUrl:'https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=14&b=1',sourceUpdatedAt:null}],shelters:[shelter]};
 const result=prepareSnapshot('pps',p,{water:[],rainfall:[],now});assert.equal(result.complete,false);assert.equal(result.payload.shelters[0].privateField,undefined);assert.equal(result.payload.shelters[0].occupancyPercent,null);
 const missing=prepareSnapshot('pps',{...p,shelters:[]},{water:[],rainfall:[],now,previous:result.payload});assert.equal(missing.payload.shelters.length,1);assert.equal(missing.report.retained,1);
 assert.throws(()=>prepareSnapshot('pps',{...p,shelters:[{...shelter,sourceUrl:'https://evil.test'}]},{now}));
});
test('cross-instance cooldown denial stops collection and staging',async()=>{
 let touched=false;const handler=createHandler({verify:async()=>({uid:'u',authTime:1}),lookup:async()=>({localId:'u',emailVerified:true}),isReviewer:async()=>true,claim:async()=>{throw Object.assign(new Error('Wait before retrying'),{status:429});},previous:async()=>{touched=true;},collect:async()=>{touched=true;},stage:async()=>{touched=true;}},[]);
 assert.equal((await handler(req({action:'collect',kind:'water'}))).status,429);assert.equal(touched,false);
});

test('observations cannot postdate their source retrieval time',()=>{
 assert.throws(()=>prepare(payload([{...row,retrievedAt:'2026-12-07T03:50:00Z'}])));
});
test('complete PPS capture cannot infer closures from older regional data',()=>{
 const sourceUrl='https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1';const regions=[{state:'SEL',sourceUrl,sourceUpdatedAt:'2026-12-07T03:50:00Z'},{state:'WLH',sourceUrl:'https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=14&b=1',sourceUpdatedAt:null}];
 const p={schemaVersion:1,retrievedAt:new Date(now).toISOString(),regions,shelters:[]};
 assert.throws(()=>prepareSnapshot('pps',p,{now,complete:true,previous:{...p,regions:[{...regions[0],sourceUpdatedAt:'2026-12-07T03:55:00Z'},regions[1]]}}));
});

test('entirely failed incoming capture with previous valid data rejects staging',()=>{
 assert.throws(()=>prepare(payload([{...row,sourceStatus:'unavailable',observedAt:null,levelM:null,thresholds:null}]),payload([row])));
});

test('partial failure preserves previous row while accepting other successful stations',()=>{
 const other={...water[0],historyKey:'B',gaugeId:'2'};const good={...row,historyKey:'B',gaugeId:'2'};
 const result=prepareSnapshot('water',payload([{...row,sourceStatus:'unavailable',observedAt:null,levelM:null,thresholds:null},good]),{water:[...water,other],rainfall:[],previous:payload([row]),now});
 assert.equal(result.payload.stations[0].observedAt,row.observedAt);assert.equal(result.report.retained,1);assert.equal(result.payload.stations[1].levelM,3);
});

test('PPS imported snapshots enforce the database 500 shelter bound',()=>{
 const p={schemaVersion:1,retrievedAt:new Date(now).toISOString(),regions:[{state:'SEL',sourceUrl:'https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1',sourceUpdatedAt:null},{state:'WLH',sourceUrl:'https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=14&b=1',sourceUpdatedAt:null}],shelters:Array.from({length:501},()=>({}))};
 assert.throws(()=>prepareSnapshot('pps',p,{now}),/Invalid PPS snapshot/);
});

const draftId='70000000-0000-4000-8000-000000000001';const commandId='70000000-0000-4000-8000-000000000002';
test('publish revalidates enabled identity and reviewer, uses authoritative UID, and preserves retry command',async()=>{
 const calls=[];const deps={verify:async()=>({uid:'real',authTime:1}),lookup:async()=>({localId:'real',emailVerified:true}),isReviewer:async()=>true,claim:async()=>{throw Error('No capture cooldown for publish');},publish:async args=>{calls.push(args);return {kind:'water',revision:1,alreadyPublished:calls.length>1};}};
 const handler=createHandler(deps,[]);
 for(let i=0;i<2;i++){const response=await handler(req({action:'publish',draftId,commandId}));assert.equal(response.status,200);assert.equal((await response.json()).publication.alreadyPublished,i>0);}
 assert.deepEqual(calls,[{p_uid:'real',p_draft_id:draftId,p_command_id:commandId},{p_uid:'real',p_draft_id:draftId,p_command_id:commandId}]);
 for(const user of [{localId:'real',disabled:true,emailVerified:true},{localId:'real',validSince:'2',emailVerified:true}]){
 const blocked=createHandler({...deps,lookup:async()=>user},[]);assert.equal((await blocked(req({action:'publish',draftId,commandId}))).status,401);
 }
 const blocked=createHandler({...deps,isReviewer:async()=>false},[]);assert.equal((await blocked(req({action:'publish',draftId,commandId}))).status,403);assert.equal(calls.length,2);
});
test('publish rejects malformed UUID or extra identity fields',async()=>{
 for(const body of [{action:'publish',draftId:'bad',commandId},{action:'publish',draftId,commandId,uid:'spoof'},{action:'publish',draftId,commandId,kind:'water'}])assert.equal((await createHandler({},[])(req(body))).status,400);
});

test('cooldown response exposes bounded wait metadata and never collects',async()=>{
 let calls=0;const handler=createHandler({verify:async()=>({uid:'u',authTime:1}),lookup:async()=>({localId:'u',emailVerified:true}),isReviewer:async()=>true,claim:async()=>{throw Object.assign(Error('wait'),{status:429});},collect:async()=>{calls++;}},[]);
 const response=await handler(req({action:'collect',kind:'water'}));assert.equal(response.status,429);assert.equal(response.headers.get('Retry-After'),'60');assert.equal((await response.json()).retryAfterSeconds,60);assert.equal(calls,0);
});

test('validation errors are actionable but never expose unexpected source internals',async()=>{
 for(const [message,expected] of [['Invalid timestamp','Source time could not be verified. Previous publication preserved.'],['PRIVATE SOURCE INTERNALS','Source snapshot failed validation. Previous publication preserved.']]){
 const handler=createHandler({verify:async()=>({uid:'u',authTime:1}),lookup:async()=>({localId:'u',emailVerified:true}),isReviewer:async()=>true,claim:async()=>{},previous:async()=>null,collect:async()=>({stations:[]}),prepare:()=>{throw Error(message);}},[]);
 const response=await handler(req({action:'collect',kind:'water'}));assert.equal(response.status,400);assert.deepEqual(await response.json(),{error:expected});}
});
