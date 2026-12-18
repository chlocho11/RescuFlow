import {useCallback,useEffect,useState} from 'react';
import {monitoringUpdatedEvent} from '../../components/data/monitoringRefresh';
import {loadLocalFloodRisk,parseLocalFloodRisk,type FloodRiskSource,type LocalFloodRisk} from './floodRiskData';
type Snapshot={area:string;data?:LocalFloodRisk};
export function useLocalFloodRisk(area:string,enabled=true,source:FloodRiskSource=loadLocalFloodRisk){
 const [snapshot,setSnapshot]=useState<Snapshot>();const [clock,setClock]=useState(Date.now);const [revision,setRevision]=useState(0);
 const reload=useCallback(()=>setRevision(value=>value+1),[]);
 useEffect(()=>{
  if(!enabled)return;const controller=new AbortController();let pending=false;
  async function load(){if(pending||controller.signal.aborted)return;pending=true;
   try{const value=await source(area,controller.signal);if(!controller.signal.aborted){setClock(Date.now());setSnapshot({area,data:parseLocalFloodRisk(value,area)});}}
   catch{if(!controller.signal.aborted){setClock(Date.now());setSnapshot({area});}}finally{pending=false;}}
  const resume=()=>{setClock(Date.now());if(!document.hidden)void load();};void load();
  const timer=window.setInterval(resume,60000);window.addEventListener(monitoringUpdatedEvent,resume);window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume);
  return()=>{controller.abort();window.clearInterval(timer);window.removeEventListener(monitoringUpdatedEvent,resume);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume);};
 },[area,enabled,source,revision]);
 const current=snapshot?.area===area?snapshot:undefined;const expiry=current?.data?.validUntil?Date.parse(current.data.validUntil):NaN;
 useEffect(()=>{if(!Number.isFinite(expiry)||expiry<=Date.now())return;const timer=window.setTimeout(()=>setClock(Date.now()),Math.max(1,expiry-Date.now()));return()=>window.clearTimeout(timer);},[expiry]);
 const expired=Number.isFinite(expiry)&&expiry<=clock;const data=expired?undefined:current?.data;
 return {status:!current?'loading' as const:!data?'unavailable' as const:'ready' as const,data,reload};
}
