export const validPoint = p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && p.lat >= 2 && p.lat <= 4.2 && p.lng >= 100 && p.lng <= 103;
export function validatePpsSnapshot(data) {
  if(data?.schemaVersion!==1 || !Array.isArray(data.shelters) || !Array.isArray(data.regions) ||
    !['SEL','WLH'].every(state=>data.regions.filter(r=>r.state===state).length===1) || !Number.isFinite(Date.parse(data.retrievedAt))) throw Error('Invalid PPS snapshot');
  const ids=new Set();
  for(const row of data.shelters) {
    const id=`${row.state}:${row.id}`;
    if(!['SEL','WLH'].includes(row.state)||!row.id||!row.name||!validPoint(row)||ids.has(id)||
      !(row.occupancyPercent===null || typeof row.occupancyPercent==='number'&&Number.isFinite(row.occupancyPercent)&&row.occupancyPercent>=0)) throw Error('Invalid PPS record');
    ids.add(id);
  }
  return data;
}
const rad=x=>x*Math.PI/180;
function distance(a,b) {
  const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lng-a.lng)/2)**2;
  return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));
}
export function recommendPps(snapshot,point) {
  validatePpsSnapshot(snapshot);
  if(!validPoint(point)) throw Error('Unsupported location');
  const options=snapshot.shelters.filter(s=>s.active===true&&s.disaster==='Banjir').map(s=>({
    id:`jkm-${s.state}-${s.id}`,name:s.name,district:s.district,mukim:s.mukim,position:{lat:s.lat,lng:s.lng},
    distanceKm:distance(point,s),occupancyPercent:s.occupancyPercent,sourceUpdatedAt:s.sourceUpdatedAt,
    capacity:s.occupancyPercent===null?'Occupancy unavailable':s.occupancyPercent>=100?'At capacity':s.occupancyPercent>=75?'Filling up':'Lower reported occupancy',
  })).sort((a,b)=>a.distanceKm-b.distanceKm||a.id.localeCompare(b.id)).slice(0,1);
  return {retrievedAt:snapshot.retrievedAt,mode:'rules',options:options.map((s,i)=>({...s,
    reason:s.capacity==='At capacity'?'Reported at capacity; confirm arrangements before travelling.':
      s.occupancyPercent===null?'Nearest listed PPS; occupancy has not been reported.':
      `${i===0?'Nearest listed PPS':'Another nearby PPS'} · ${s.occupancyPercent.toFixed(0)}% reported occupancy.`,
  }))};
}
