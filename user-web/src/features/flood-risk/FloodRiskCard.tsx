import {ChevronRight,LoaderCircle,OctagonAlert,ShieldCheck,TriangleAlert,CircleHelp} from 'lucide-react';
import {Link,useLocation} from 'react-router';
import {mapDestination,navigationOrigin} from '../../app/navigation';
import {type FloodRiskSource} from './floodRiskData';
import {useLocalFloodRisk} from './useLocalFloodRisk';
import './FloodRiskCard.css';
export function FloodRiskCard({area,enabled=true,source}:{area:string;enabled?:boolean;source?:FloodRiskSource}){
 const feed=useLocalFloodRisk(area,enabled,source);const location=useLocation();if(!enabled)return null;
 const level=feed.data?.level??'unavailable';const loading=feed.status==='loading';
 const Icon=loading?LoaderCircle:level==='high'?OctagonAlert:level==='moderate'?TriangleAlert:level==='low'?ShieldCheck:CircleHelp;
 const title=loading?'Checking flood risk…':level==='high'?'High flood risk':level==='moderate'?'Moderate flood risk':level==='low'?'Low flood risk':'Risk unavailable';
 const trigger=feed.data?.triggerGaugeIds[0];const category=trigger?.startsWith('jps-rain-')?'rainfall':trigger?'station':undefined;
 const prefix=location.pathname.startsWith('/volunteer')?'/volunteer':'';
 return <section className="home-flood-risk" aria-label="Flood risk" aria-busy={loading} data-risk={level}>
  <span className="home-flood-risk-icon"><Icon size={25} aria-hidden="true" className={loading?'home-risk-spinner':undefined}/></span>
  <div className="home-flood-risk-copy"><h2>{title}</h2>
   <p>{!loading&&level!=='unavailable'&&feed.data?.distanceKm!=null?`${feed.data.distanceKm.toFixed(1)} km from ${area} town centre`:area}</p>
  </div>
  <Link className="home-flood-risk-map" to={prefix+mapDestination(area,category,trigger)} state={navigationOrigin(location)} aria-label="View risk on map"><ChevronRight size={22} aria-hidden="true"/></Link>
 </section>;
}
