import {useMemo,useState} from 'react';
import {FloodRiskCard} from '../features/flood-risk/FloodRiskCard';
import type {LocalFloodRisk} from '../features/flood-risk/floodRiskData';
import '../pages/citizen/CitizenHome.css';
export function FloodRiskPreview(){
 const [level,setLevel]=useState<LocalFloodRisk['level']>('high');
 const source=useMemo(()=>async():Promise<LocalFloodRisk>=>({area:'Subang Jaya',level,ruleVersion:'local-risk-v1',inputFingerprint:'controlled-'+level,triggerGaugeIds:level==='unavailable'?[]:['jps-27877'],reasonCode:'controlled_preview',observedAt:level==='unavailable'?null:new Date(Date.now()-60000).toISOString(),validUntil:level==='unavailable'?null:new Date(Date.now()+600000).toISOString(),originKind:'townCentre',distanceKm:level==='high'||level==='moderate'?3.184:null,coverage:{rainfall:level!=='unavailable',water:level!=='unavailable'},rainfall:null,water:null}),[level]);
 return <div className="rf-app rf-home-screen"><main className="rf-main"><div className="home-page">
 <p>Controlled preview · no live readings or notifications</p><h1>Subang Jaya</h1>
 <label>Preview level <select value={level} onChange={e=>setLevel(e.target.value as LocalFloodRisk['level'])}>{['high','moderate','low','unavailable'].map(value=><option key={value}>{value}</option>)}</select></label>
 <FloodRiskCard key={level} area="Subang Jaya" source={source}/>
 <section className="home-quick-panel"><h2>Quick access</h2><p>SOS · Favourite places · Preparedness</p></section>
 </div></main></div>;
}
