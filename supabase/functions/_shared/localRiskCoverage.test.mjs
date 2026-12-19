import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('Subang coverage has exact catalogue identities and excludes Puchong',()=>{
 const mapping=read('./localRiskCoverage.json').areas['Subang Jaya'];
 const rain=read('../../../user-web/src/components/maps/jpsRainfallStations.json');
 const water=read('../../../user-web/src/components/maps/selangorJpsStations.json');
 assert.deepEqual(mapping.rainfall,['jps-rain-SEL-USJ1','jps-rain-SEL-27877','jps-rain-SEL-27395']);
 assert.deepEqual(mapping.water,['jps-27877']);assert.equal(mapping.representativeWater,'jps-27877');
 for(const id of mapping.rainfall){assert.equal(rain.filter(r=>'jps-rain-'+r.state+'-'+r.historyKey===id).length,1);}
 for(const id of mapping.water){assert.equal(water.filter(r=>'jps-'+r.historyKey===id).length,1);}
 for(const id of [...mapping.rainfall,...mapping.water])assert.ok(!id.includes('3015001_')&&!id.includes('3015440_'));
 const usj=water.find(r=>r.historyKey==='27877');const paired=rain.find(r=>r.historyKey==='27877');
 assert.equal(usj.lat,paired.lat);assert.equal(usj.lng,paired.lng);assert.equal(usj.gaugeId,null);
 assert.deepEqual(read('../../functions/monitoring-admin/water-catalog.json'),water);
});

test('Klang includes only its explicit 22 rain and 8 water catalogue entries',()=>{
 const coverage=read('./localRiskCoverage.json').areas;
 const rain=read('../../../user-web/src/components/maps/jpsRainfallStations.json').filter(r=>r.district==='Klang');
 const water=read('../../../user-web/src/components/maps/selangorJpsStations.json').filter(r=>r.district==='Klang');
 assert.equal(coverage.Klang.rainfall.length,22);assert.equal(coverage.Klang.water.length,8);
 assert.deepEqual(coverage.Klang.rainfall,rain.map(r=>'jps-rain-'+r.state+'-'+r.historyKey));
 assert.deepEqual(coverage.Klang.water,water.map(r=>'jps-'+r.historyKey));
 assert.equal(coverage.Klang.representativeWater,'jps-3014080_');
 for(const id of [...coverage.Klang.rainfall,...coverage.Klang.water])assert.ok(![...coverage['Subang Jaya'].rainfall,...coverage['Subang Jaya'].water].includes(id));
});
