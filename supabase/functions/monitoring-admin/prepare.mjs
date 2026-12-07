const finite = value => typeof value === 'number' && Number.isFinite(value);
const fail = message => { throw new Error(message); };
export function instant(value, now, optional=false) {
 if(optional && value===null) return null;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) fail('Invalid timestamp');
 const n=Date.parse(value); const local=Date.parse(value.slice(0,19)+'Z');
 if(!Number.isFinite(n)||n>now||new Date(local).toISOString().slice(0,19)!==value.slice(0,19))fail('Invalid timestamp');
 return value;
}
const safeText=(v,max=200)=>typeof v==='string' && v.trim() && v.length<=max && !/[<>\x00-\x1f]/.test(v) ? v.trim() : fail('Invalid public text');
const regions=[{state:'SEL',code:'10'},{state:'WLH',code:'14'}];
const url=state=>`https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=${regions.find(r=>r.state===state)?.code}&b=1`;
export function prepareSnapshot(kind,input,{water,rainfall,previous=null,now=Date.now(),complete=false}) {
 if(!['water','rainfall','pps'].includes(kind)||!input||input.schemaVersion!==1)fail('Invalid snapshot');
 const retrievedAt=instant(input.retrievedAt,now);
 const report={received:0,retained:0,available:0,unavailable:0};
 if(kind==='pps') {
  if(!Array.isArray(input.regions)||input.regions.length!==2||new Set(input.regions.map(r=>r.state)).size!==2||!Array.isArray(input.shelters)||input.shelters.length>500)fail('Invalid PPS snapshot');
  const regional=input.regions.map(r=>{if(!regions.some(a=>a.state===r.state)||r.sourceUrl!==url(r.state))fail('Invalid PPS region');return {state:r.state,sourceUrl:url(r.state),sourceUpdatedAt:instant(r.sourceUpdatedAt,now,true)};});
  if(complete) for(const region of regional){const old=previous?.regions?.find(r=>r.state===region.state);if(old?.sourceUpdatedAt&&(!region.sourceUpdatedAt||Date.parse(region.sourceUpdatedAt)<Date.parse(old.sourceUpdatedAt)))fail('Older PPS regional observation');}
  const seen=new Set(); const shelters=input.shelters.map(r=>{
   if(!/^\d{1,20}$/.test(r.id)||seen.has(r.id)||!regions.some(a=>a.state===r.state)||r.active!==true||r.disaster!=='Banjir'||r.sourceUrl!==url(r.state)||!finite(r.lat)||!finite(r.lng)||r.lat<1||r.lat>8||r.lng<99||r.lng>120)fail('Invalid PPS identity');seen.add(r.id);
   const sourceUpdatedAt=instant(r.sourceUpdatedAt,now);if(sourceUpdatedAt!==regional.find(a=>a.state===r.state).sourceUpdatedAt)fail('PPS source time mismatch');
   for(const field of ['people','families']) if(r[field]!==null&&(!Number.isSafeInteger(r[field])||r[field]<0))fail('Invalid PPS count');
   if(r.occupancyPercent!==null&&(!finite(r.occupancyPercent)||r.occupancyPercent<0))fail('Invalid occupancy');
   return {id:r.id,state:r.state,name:safeText(r.name),district:safeText(r.district),mukim:r.mukim?safeText(r.mukim):'',lat:r.lat,lng:r.lng,people:r.people,families:r.families,occupancyPercent:r.occupancyPercent,openedLabel:r.openedLabel?safeText(r.openedLabel):null,sourceUpdatedAt,sourceUrl:url(r.state),disaster:'Banjir',active:true};
  });
  report.received=shelters.length;
  for(const old of previous?.shelters??[]){const index=shelters.findIndex(r=>r.id===old.id);if(index<0&&!complete){shelters.push(old);report.retained++;}else if(index>=0&&Date.parse(old.sourceUpdatedAt)>Date.parse(shelters[index].sourceUpdatedAt)){shelters[index]=old;report.retained++;}}
  if(shelters.length>500)fail('Too many merged PPS shelters');
  report.available=shelters.length;
  return {payload:{schemaVersion:1,retrievedAt,regions:regional,shelters},readings:[],report,complete};
 }
 if(!Array.isArray(input.stations)||input.stations.length>400||!input.stations.length)fail('Invalid station rows');
 const catalog=kind==='water'?water:rainfall;
 const key=r=>kind==='water'?r.historyKey:`${r.state}:${r.historyKey}`;
 const seen=new Set(); const old=new Map((previous?.stations??[]).map(r=>[key(r),r]));
 const incoming=new Map(input.stations.map(r=>{
  const station=catalog.find(s=>key(s)===key(r));if(!station||seen.has(key(r))||(kind==='water'&&r.gaugeId!==station.gaugeId))fail('Station identity mismatch');seen.add(key(r));
  if(!['read','unavailable'].includes(r.sourceStatus)||r.sample||r.isSample||r.historicalPeak||r.historicalArea)fail('Invalid observation type');
  const observedAt=instant(r.observedAt,now,true);const captured=instant(r.retrievedAt,now);
  const value=r[kind==='water'?'levelM':'oneHourMm']; if(value!==null&&(!finite(value)||value===-9999||(kind==='rainfall'&&value<0)))fail('Invalid measurement');
  if(r.sourceStatus==='unavailable'&&(value!==null||observedAt!==null))fail('Invalid unavailable reading');
  if(value!==null&&!observedAt)fail('Missing observation time');
  if(observedAt&&Date.parse(observedAt)>Date.parse(captured))fail('Observation postdates retrieval');
  let thresholds=null;
  if(kind==='water'&&r.thresholds!==null){const {alertM,warningM,dangerM}=r.thresholds??{};if(![alertM,warningM,dangerM].every(finite)||!(alertM<warningM&&warningM<dangerM))fail('Invalid thresholds');thresholds={alertM,warningM,dangerM};}
  return [key(r),{historyKey:station.historyKey,...(kind==='water'?{gaugeId:station.gaugeId}:{state:station.state}),retrievedAt:captured,sourceStatus:r.sourceStatus,observedAt,[kind==='water'?'levelM':'oneHourMm']:value,...(kind==='water'?{thresholds}:{}),...(r.sourceStatus==='unavailable'?{reason:'Source observation unavailable'}:{})}];
 }));
 if(![...incoming.values()].some(r=>r.sourceStatus==='read'&&r[kind==='water'?'levelM':'oneHourMm']!==null))fail('No incoming usable observations; previous snapshot preserved');
 report.received=incoming.size;
 const stations=catalog.map(s=>{let row=incoming.get(key(s));const prior=old.get(key(s));const field=kind==='water'?'levelM':'oneHourMm';
  if(prior&&prior[field]!==null&&(!row||row[field]===null||Date.parse(row.observedAt)<Date.parse(prior.observedAt))){row=prior;report.retained++;}
  if(!row)row={historyKey:s.historyKey,...(kind==='water'?{gaugeId:s.gaugeId}:{state:s.state}),retrievedAt,sourceStatus:'unavailable',observedAt:null,[field]:null,...(kind==='water'?{thresholds:null}:{}),reason:'No source observation supplied'};
  if(row[field]!==null)report.available++;else report.unavailable++;return row;
 });
 if(!report.available)fail('No usable observations; previous snapshot preserved');
 const readings=stations.flatMap((r,index)=>{const s=catalog[index];const value=r[kind==='water'?'levelM':'oneHourMm'];if(r.sourceStatus!=='read'||value===null||Date.parse(r.observedAt)<=now-1800000||(kind==='water'&&!r.thresholds))return [];
 return [{stationId:kind==='water'?`jps-${s.historyKey}`:`jps-rain-${s.state}-${s.historyKey}`,kind,stationName:s.name,lat:s.lat,lng:s.lng,value,observedAt:r.observedAt,...(kind==='water'?{thresholds:r.thresholds}:{})}];});
 return {payload:{schemaVersion:1,retrievedAt,stations},readings,report,complete:false};
}
