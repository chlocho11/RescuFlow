import { test } from 'node:test';import assert from 'node:assert/strict';
import { collectSnapshot } from './collect.mjs';
import {parseStationHistory} from './water-parser.mjs';import {parseStationHistory as originalWater} from '../../../scripts/jps-selangor-manual.mjs';
import {parseRainfallTable} from './rainfall-parser.mjs';import {parseRainfallTable as originalRain} from '../../../scripts/jps-rainfall-manual.mjs';
import {parseDashboard,joinShelters} from './pps-parser.mjs';import {parseDashboard as originalPage,joinShelters as originalJoin} from '../../../scripts/jkm-shelters-manual.mjs';
const now=Date.parse('2026-12-07T04:00:00Z');const stations=Array.from({length:12},(_,i)=>({historyKey:String(i),gaugeId:String(i),name:'Station '+i}));
test('water capture bounds concurrency, fixed host, and retains parser semantics',async()=>{
 let active=0,max=0;const payload=s=>({info:{name:s.name,alert:1,warning:2,danger:3},values:[{dt:'07/12/2026 11:55:00',clean:'4'}]});
 assert.deepEqual(parseStationHistory(stations[0],payload(stations[0]),now),originalWater(stations[0],payload(stations[0]),now));
 const result=await collectSnapshot('water',{water:stations,rainfall:[],now:()=>now,fetcher:async(url,options)=>{assert.equal(url.hostname,'publicinfobanjir.water.gov.my');assert.equal(options.redirect,'error');assert.equal(options.headers['User-Agent'],'RescuFlow/1.0 (manual flood monitoring)');assert.equal(options.headers.Accept,'application/json');active++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,2));active--;return Response.json(payload(stations[Number(url.searchParams.get('station'))]));}});
 assert.ok(max<=4);assert.ok(max>1);assert.equal(result.stations.length,12);assert.equal(result.stations.filter(r=>r.sourceStatus==='read').length,12);
});
test('deadline terminates hung fetches even if fetcher ignores abort; no retry storm',async()=>{
 let calls=0;const start=Date.now();const result=await collectSnapshot('water',{water:stations,rainfall:[],deadlineMs:30,requestMs:10,fetcher:async()=>{calls++;return await new Promise(()=>{});}});
 assert.ok(Date.now()-start<500);assert.ok(calls<=12);assert.ok(result.stations.every(r=>r.sourceStatus==='unavailable'));
});
const region={state:'SEL',code:'10',name:'Selangor'};const page=(code='10')=>`Dikemaskini pada 07 Dec 2026, 11:55 AM<h6>PPS BUKA</h6><h5>0</h5><div id="mapBuka" data-bs-negeri="${code}" data-bs-bencana="1"></div><table class="table-senarai-pps" data-bs-a="${code}" data-bs-b="1" data-bs-seasonmain-id="1" data-bs-seasonnegeri-id="2"></table>`;
test('PPS portable parsers match CLI and full capture reconciles both fixed regions',async()=>{
 assert.deepEqual(parseDashboard(page(),region),originalPage(page(),region));assert.deepEqual(joinShelters(region,parseDashboard(page(),region),[],null),originalJoin(region,parseDashboard(page(),region),[],null));
 const result=await collectSnapshot('pps',{now:()=>now,fetcher:async url=>{assert.equal(url.hostname,'infobencanajkmv2.jkm.gov.my');if(url.pathname.includes('landing'))return new Response(page(url.searchParams.get('a')));return Response.json(url.pathname.includes('pusat-buka')?[]:null);}});
 assert.equal(result.regions.length,2);assert.deepEqual(result.shelters,[]);
 await assert.rejects(collectSnapshot('pps',{now:()=>now,fetcher:async()=>new Response('fail',{status:503})}));
});
test('rain portable parser matches CLI validation failures',()=>{for(const parser of [parseRainfallTable,originalRain])assert.throws(()=>parser('<table></table>'),/header/);});

import {readFileSync} from 'node:fs';
test('bundled catalogs and portable parser bodies exactly match reviewed CLI contracts',()=>{
 for(const [source,target,start,end] of [['jps-selangor-manual.mjs','water-parser.mjs','const normalize','export async function collectStations'],['jps-rainfall-manual.mjs','rainfall-parser.mjs','const text','export async function collectRainfall'],['jkm-shelters-manual.mjs','pps-parser.mjs','const normalise','export async function collectShelters']]){
  const original=readFileSync(new URL('../../../scripts/'+source,import.meta.url),'utf8');const portable=readFileSync(new URL(target,import.meta.url),'utf8');assert.ok(portable.includes(original.slice(original.indexOf(start),original.indexOf(end)).trimEnd()));
 }
 for(const [source,target] of [['selangorJpsStations.json','water-catalog.json'],['jpsRainfallStations.json','rainfall-catalog.json']])assert.deepEqual(JSON.parse(readFileSync(new URL('../../../user-web/src/components/maps/'+source,import.meta.url))),JSON.parse(readFileSync(new URL(target,import.meta.url))));
});

test('PPS permits slower cloud responses while retaining a bounded complete capture',async t=>{
 t.mock.timers.enable({apis:['setTimeout','Date'],now});
 const settled=collectSnapshot('pps',{now:()=>Date.now(),fetcher:async url=>{await new Promise(resolve=>setTimeout(resolve,9000));if(url.pathname.includes('landing'))return new Response(page(url.searchParams.get('a')));return Response.json(url.pathname.includes('pusat-buka')?[]:null);}}).then(value=>({value}),error=>({error}));
 for(let i=0;i<4;i++){t.mock.timers.tick(9000);await new Promise(resolve=>setImmediate(resolve));}
 const result=await settled;assert.equal(result.error,undefined);assert.deepEqual(result.value.shelters,[]);assert.equal(result.value.regions.length,2);
});
