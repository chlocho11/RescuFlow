import coverage from '../../../../supabase/functions/_shared/localRiskCoverage.json';
import type {CitizenMapRecord} from '../../components/maps/citizenMapData';
import {homeAreas,type HomeArea} from './homeAreas';
import {townDistanceKm,type NearbyTownReading} from './nearbyStationReadings';
type Membership={rainfall:string[];water:string[];representativeWater:string};
export function localAreaMembership(area:string):Membership|undefined{return (coverage.areas as Record<string,Membership>)[area];}
/** Reviewed localities only. Home may display saved measurements; alerts retain the fresh-only default. */
export function selectLocalAreaReadings(records:CitizenMapRecord[],area:HomeArea,now:number,includeSaved=false){
 const membership=localAreaMembership(area);if(!membership)return {reviewed:false,rainfall:undefined,river:undefined};
 const allowed=new Set([...membership.rainfall,...membership.water]);
 const latest=new Map<string,{record:CitizenMapRecord;at:number;conflict:boolean}>();
 for(const record of records){
  if(!allowed.has(record.id)||record.sample)continue;
  const reading=record.kind==='rainfall'?record.rainfall:record.kind==='station'?record.waterLevel:undefined;
  const at=Date.parse(reading?.observedAt??'');if(!Number.isFinite(at)||at>now)continue;
  const previous=latest.get(record.id);
  if(!previous||at>previous.at)latest.set(record.id,{record,at,conflict:false});
  else if(at===previous.at&&JSON.stringify(record)!==JSON.stringify(previous.record))previous.conflict=true;
 }
 const readings:NearbyTownReading[]=[];
 for(const {record,at,conflict} of latest.values()){
  if(conflict||!Number.isFinite(now)||(!includeSaved&&now-at>=30*60000))continue;
  const isRain=record.kind==='rainfall';if(isRain&&!membership.rainfall.includes(record.id)||!isRain&&!membership.water.includes(record.id))continue;
  const value=isRain?record.rainfall?.oneHourMm:record.waterLevel?.levelM;
  if(value==null||!Number.isFinite(value)||isRain&&(value<0||record.rainfall?.historicalPeak))continue;
  const distanceKm=townDistanceKm(homeAreas[area],record.position);if(!Number.isFinite(distanceKm))continue;
  readings.push({record,distanceKm,observedAt:new Date(at).toISOString(),label:'Measured observation',value:isRain?`${value.toFixed(1)} mm in the last hour`:`${value.toFixed(2)} m at station datum`});
 }
 const rain=readings.filter(r=>r.record.kind==='rainfall');
 const latestRain=Math.max(...rain.map(r=>Date.parse(r.observedAt)));
 const rainfall=rain.filter(r=>!includeSaved||now-Date.parse(r.observedAt)<30*60000||latestRain-Date.parse(r.observedAt)<30*60000).sort((a,b)=>(b.record.rainfall!.oneHourMm!-a.record.rainfall!.oneHourMm!)||Date.parse(b.observedAt)-Date.parse(a.observedAt)||a.record.id.localeCompare(b.record.id))[0];
 const river=readings.find(r=>r.record.kind==='station'&&r.record.id===membership.representativeWater);
 return {reviewed:true,rainfall,river};
}
