import { useState } from "react";
import { Link } from "react-router";
import { ChevronRight, CloudRain, MapPin, ShieldCheck, TriangleAlert, Waves } from "lucide-react";
import { forecast } from "../../../prototype/awareness";
import { MapView } from "./MapView";
import "./CitizenHome.css";

export function CitizenHome() {
  const [area, setArea] = useState("Subang Jaya");
  const [state, setState] = useState("warning");
  return <div className="ios-home">
    <header className="ios-home-title"><h1>Home</h1><p>Your local flood situation</p></header>
    <label className="ios-home-area"><MapPin size={19}/><select aria-label="Selected area" value={area} onChange={e=>setArea(e.target.value)}>{["Subang Jaya","Shah Alam","Klang","Petaling Jaya"].map(a=><option key={a}>{a}</option>)}</select><span>Selangor</span></label>
    <section className={`ios-home-warning ${state}`} aria-labelledby="home-warning-title">
      <div className="ios-home-warning-label"><TriangleAlert size={19}/><span>{state==="warning"?"Warning example":state==="normal"?"No current warning in sample":"Data unavailable"}</span></div>
      <h2 id="home-warning-title">{state==="warning"?"Heavy rain may affect low-lying areas":state==="normal"?"Stay aware of changing conditions":"Current conditions cannot be confirmed"}</h2>
      <p>{state==="unavailable"?"A missing feed does not mean the area is safe. Check official guidance and local conditions.":`For ${area}, prepare essentials and monitor water around you. Avoid walking or driving through floodwater.`}</p>
      <small>METMalaysia-style sample · Issued 08:45 MYT · Valid until 12:00</small>
      <Link to="/alerts/warning-usj">Read warning details<ChevronRight size={17}/></Link>
    </section>
    <Link className="ios-home-rescue" to="/sos"><span className="ios-home-icon red"><TriangleAlert size={21}/></span><span><strong>Request rescue</strong><small>Tell us where help is needed</small></span><ChevronRight size={19}/></Link>
    <section className="ios-home-section" aria-labelledby="home-observations"><h2 id="home-observations">Current observations</h2><div className="ios-home-group">
      <Link className="ios-home-row" to="/alerts/station-usj"><span className="ios-home-icon blue"><Waves size={21}/></span><span><strong>River level <b className="ios-home-value">4.20 m</b></strong><small>Sample station SJ-01 · Alert</small><small>07:30 MYT · Stale · JPS-style sample</small></span><ChevronRight size={17}/></Link>
      <Link className="ios-home-row" to="/alerts/rain-usj"><span className="ios-home-icon cyan"><CloudRain size={21}/></span><span><strong>Rainfall <b className="ios-home-value">32 mm</b></strong><small>Sample station SJ-02 · Over 1 hour</small><small>06:30–07:30 MYT · Source error</small></span><ChevronRight size={17}/></Link>
    </div><p className="ios-home-footnote">River level uses the station datum, not local flood depth.</p></section>
    <section className="ios-home-section" aria-labelledby="home-forecast"><h2 id="home-forecast">Short forecast</h2><div className="ios-home-group ios-home-forecast">{forecast.map(f=><div key={f.time}><span>{f.time}</span><CloudRain size={25}/><strong>{f.condition}</strong></div>)}</div><p className="ios-home-footnote">Forecast example · Issued 09:00 MYT · METMalaysia-style sample</p></section>
    <section className="ios-home-section" aria-labelledby="home-map"><div className="ios-home-section-head"><h2 id="home-map">Flood map</h2><Link to="/map">Open map<ChevronRight size={14}/></Link></div><div className="ios-home-group ios-home-map"><MapView compact/></div></section>
    <section className="ios-home-section" aria-labelledby="home-nearby"><div className="ios-home-section-head"><h2 id="home-nearby">Nearby warnings</h2><Link to="/alerts">All alerts</Link></div><div className="ios-home-group"><Link className="ios-home-row" to="/alerts/warning-usj"><span className="ios-home-icon orange"><TriangleAlert size={21}/></span><span><strong>Heavy rain warning</strong><small>Subang Jaya and surrounding areas · 08:45 MYT</small></span><ChevronRight size={17}/></Link>{["Shah Alam","Petaling Jaya","Klang"].map(a=><Link className="ios-home-row" to="/map" key={a}><span className="ios-home-icon blue"><MapPin size={21}/></span><span><strong>{a}</strong><small>Sample warning context · Check area details</small></span><ChevronRight size={17}/></Link>)}</div></section>
    <Link className="ios-home-row ios-home-group" to="/preparedness"><span className="ios-home-icon green"><ShieldCheck size={21}/></span><span><strong>Preparedness guide</strong><small>Before, during and after a flood</small></span><ChevronRight size={17}/></Link>
    {import.meta.env.DEV&&<details className="rf-state-controls"><summary>Development: awareness state</summary><select aria-label="Awareness scenario" value={state} onChange={e=>setState(e.target.value)}><option value="warning">Warning</option><option value="normal">Normal</option><option value="unavailable">Unavailable</option></select></details>}
  </div>;
}
