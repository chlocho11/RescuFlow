import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../user-web/public/citizen-push-worker.js',import.meta.url),'utf8');
const id='80000000-0000-4000-8000-000000000001';
function run(message){const shown=[],listeners={};const self={addEventListener:(name,fn)=>listeners[name]=fn,registration:{showNotification:async(...args)=>shown.push(args)}};vm.runInNewContext(source,{self,URL,URLSearchParams,Date});listeners.push({data:{json:()=>message},waitUntil:()=>{}});return shown;}
const payload=kind=>({version:1,id,kind,title:kind==='flood_risk'?'High flood risk near Subang Jaya':'Rain forecast',body:'Subang Jaya · 3.2 km from town centre',tag:'rescuflow-event-'+id,path:'/alerts',expiresAt:new Date(Date.now()+60000).toISOString()});
test('worker displays risk and forecast payloads with role-safe alert routes',()=>{
 for(const kind of ['flood_risk','rain_forecast'])for(const path of ['/alerts','/volunteer/alerts','/admin/alerts']){const shown=run({...payload(kind),path});assert.equal(shown.length,1);assert.equal(shown[0][1].data.path,path);}
});
test('worker rejects expired or misrouted risk/forecast pushes',()=>{
 for(const kind of ['flood_risk','rain_forecast']){assert.equal(run({...payload(kind),path:'/track'}).length,0);assert.equal(run({...payload(kind),expiresAt:'2020-01-01T00:00:00Z'}).length,0);}
});
