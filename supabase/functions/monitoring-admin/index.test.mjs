import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import {createHandler} from './handler.mjs';import {prepareSnapshot} from './prepare.mjs';
const require=createRequire(new URL('../../../user-web/package.json',import.meta.url));const ts=require('typescript');
const text=readFileSync(new URL('./index.ts',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replace('export default','return');
const transformed=ts.transpileModule(text,{reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.ESNext}});
test('Edge entry transpiles without syntax diagnostics',()=>{assert.deepEqual(transformed.diagnostics,[]);});
test('real Edge entry authenticates then reviewer/cooldown/prior/stage in order using service credentials',async()=>{
 const calls=[];const now=new Date().toISOString();let captured=0;
 const water=[{historyKey:'A',gaugeId:'1',name:'Synthetic Station',lat:3,lng:101}];
 const payload={schemaVersion:1,retrievedAt:now,stations:[{historyKey:'A',gaugeId:'1',retrievedAt:now,observedAt:now,sourceStatus:'read',levelM:3,thresholds:{alertM:1,warningM:2,dangerM:3}}]};
 const fakeFetch=async(url,options)=>{
  assert.equal(options.headers.apikey,'SERVER-TEST');assert.equal(options.headers.Authorization,'Bearer SERVER-TEST');
  const name=new URL(url).pathname.split('/').at(-1);calls.push(name);
  if(name==='sos_reviewers')return Response.json([{uid:'trusted-uid'}]);
  if(name==='claim_monitoring_capture'){assert.deepEqual(JSON.parse(options.body),{p_uid:'trusted-uid',p_kind:'water'});return Response.json(true);}
  if(name==='get_monitoring_snapshot')return Response.json(null);
  if(name==='stage_monitoring_snapshot'){const args=JSON.parse(options.body);assert.equal(args.p_uid,'trusted-uid');assert.equal(args.p_complete,false);assert.equal(args.p_readings[0].stationName,'Synthetic Station');return Response.json({id:'test-draft'});}
  throw Error('Unexpected request');
 };
 const entry=new Function('firebase','createHandler','prepareSnapshot','collectSnapshot','water','rainfall','Deno','fetch',transformed.outputText)(
 {verify:async()=>({uid:'trusted-uid',authTime:1}),lookup:async()=>({localId:'trusted-uid',emailVerified:true})},createHandler,prepareSnapshot,async()=>{captured++;return payload;},water,[],{env:{get:key=>({SUPABASE_URL:'https://database.test',SUPABASE_SERVICE_ROLE_KEY:'SERVER-TEST'})[key]}},fakeFetch);
 const response=await entry.fetch(new Request('https://edge.test',{method:'POST',headers:{authorization:'Bearer test'},body:JSON.stringify({action:'import',kind:'water',payload})}));
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{draft:{id:'test-draft'}});assert.equal(captured,0);
 assert.deepEqual(calls,['sos_reviewers','claim_monitoring_capture','get_monitoring_snapshot','stage_monitoring_snapshot']);
});


test('real Edge publication maps conflict to safe actionable 409 and hides private database internals',async()=>{
 for(const status of [409,500]){
 const entry=new Function('firebase','createHandler','prepareSnapshot','collectSnapshot','water','rainfall','Deno','fetch',transformed.outputText)(
 {verify:async()=>({uid:'trusted-uid',authTime:1}),lookup:async()=>({localId:'trusted-uid',emailVerified:true})},createHandler,prepareSnapshot,async()=>{throw Error('No collection');},[],[],{env:{get:key=>({SUPABASE_URL:'https://database.test',SUPABASE_SERVICE_ROLE_KEY:'SERVER-TEST'})[key]}},async(url)=>new URL(url).pathname.endsWith('sos_reviewers')?Response.json([{uid:'trusted-uid'}]):Response.json({message:'PRIVATE SQL TABLE INTERNALS'},{status}));
 const response=await entry.fetch(new Request('https://edge.test',{method:'POST',headers:{authorization:'Bearer test'},body:JSON.stringify({action:'publish',draftId:'70000000-0000-4000-8000-000000000001',commandId:'70000000-0000-4000-8000-000000000002'})}));
 assert.equal(response.status,status===409?409:503);
 assert.deepEqual(await response.json(),{error:status===409?'Preview expired or published readings changed. Prepare a fresh preview.':'Monitoring preparation unavailable. Previous publication preserved.'});
 }
});
