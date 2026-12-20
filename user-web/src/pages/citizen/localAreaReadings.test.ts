import {expect,it} from 'vitest';
import {selectLocalAreaReadings} from './localAreaReadings';
import type {CitizenMapRecord} from '../../components/maps/citizenMapData';
const now=Date.parse('2026-12-16T03:00:00Z');
const rain=(id:string,value:number|null,age=1):CitizenMapRecord=>({id,kind:'rainfall',title:'TEST ONLY '+id,position:{lat:3.05,lng:101.6},summary:'',meta:'',status:'Observation',sample:false,rainfall:{state:'SEL',district:'Petaling',oneHourMm:value,observedAt:new Date(now-age*60000).toISOString(),retrievedAt:null}});
it('uses the maximum Subang measurement and excludes nearer/higher Puchong and district neighbours',()=>{
 const selected=selectLocalAreaReadings([rain('jps-rain-SEL-USJ1',4),rain('jps-rain-SEL-27395',20),rain('jps-rain-SEL-3015001_',99),rain('jps-rain-SEL-3015440_',88)],'Subang Jaya',now);
 expect(selected.rainfall?.record.id).toBe('jps-rain-SEL-27395');expect(selected.rainfall?.value).toBe('20.0 mm in the last hour');expect(selected.river).toBeUndefined();
});
it('preserves zero, refuses historical/future/negative/missing and uses newest station version',()=>{
 expect(selectLocalAreaReadings([rain('jps-rain-SEL-USJ1',0)],'Subang Jaya',now).rainfall?.value).toContain('0.0');
 for(const row of [rain('jps-rain-SEL-USJ1',99,30),rain('jps-rain-SEL-USJ1',99,-1),rain('jps-rain-SEL-USJ1',-1),rain('jps-rain-SEL-USJ1',null)])expect(selectLocalAreaReadings([row],'Subang Jaya',now).rainfall).toBeUndefined();
 const newer=rain('jps-rain-SEL-USJ1',2),older=rain('jps-rain-SEL-USJ1',40,2);expect(selectLocalAreaReadings([older,newer],'Subang Jaya',now).rainfall?.value).toContain('2.0');
 expect(selectLocalAreaReadings([newer,{...newer,rainfall:{...newer.rainfall!,oneHourMm:8}}],'Subang Jaya',now).rainfall).toBeUndefined();
});
it('uses only the representative USJ water gauge, not maximum across station datums',()=>{
 const water=(id:string,value:number):CitizenMapRecord=>({...rain(id,0),kind:'station',rainfall:undefined,waterLevel:{levelM:value,condition:'normal',district:'Petaling',observedAt:new Date(now-60000).toISOString(),retrievedAt:null}});
 const selected=selectLocalAreaReadings([water('jps-3015001_',100),water('jps-27877',8)],'Subang Jaya',now);expect(selected.river?.record.id).toBe('jps-27877');expect(selected.river?.value).toContain('8.00');
 expect(selectLocalAreaReadings([],'Klang',now).reviewed).toBe(true);
});

it('Klang selects its peak rain and Bandar Klang river while rejecting Subang measurements',()=>{
 const water=(id:string,value:number):CitizenMapRecord=>({...rain(id,0),kind:'station',rainfall:undefined,waterLevel:{levelM:value,condition:'normal',district:'Klang',observedAt:new Date(now-60000).toISOString(),retrievedAt:null}});
 const result=selectLocalAreaReadings([rain('jps-rain-SEL-3014080_',4),rain('jps-rain-SEL-27928',15),rain('jps-rain-SEL-USJ1',99),water('jps-3014080_',2),water('jps-27233',30),water('jps-27877',100)],'Klang',now);
 expect(result.reviewed).toBe(true);expect(result.rainfall?.record.id).toBe('jps-rain-SEL-27928');expect(result.river?.record.id).toBe('jps-3014080_');
 expect(selectLocalAreaReadings([rain('jps-rain-SEL-27928',15,30)],'Klang',now).rainfall).toBeUndefined();
});

it('Home retains dated measured values without weakening fresh-only selection',()=>{
 const rows=[rain('jps-rain-SEL-USJ1',50,1440),rain('jps-rain-SEL-27395',0,60)];
 expect(selectLocalAreaReadings(rows,'Subang Jaya',now).rainfall).toBeUndefined();
 expect(selectLocalAreaReadings(rows,'Subang Jaya',now,true).rainfall?.value).toBe('0.0 mm in the last hour');
 expect(selectLocalAreaReadings([],'Subang Jaya',now,true).rainfall).toBeUndefined();
 const water:CitizenMapRecord={...rain('jps-27877',0,60),kind:'station',rainfall:undefined,waterLevel:{levelM:8.2,condition:'unknown',observedAt:new Date(now-3600000).toISOString(),retrievedAt:null,district:'Petaling'}};
 expect(selectLocalAreaReadings([water],'Subang Jaya',now,true).river?.value).toBe('8.20 m at station datum');
 expect(selectLocalAreaReadings([rain('jps-rain-SEL-USJ1',null,60)],'Subang Jaya',now,true).rainfall).toBeUndefined();
});
