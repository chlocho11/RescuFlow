import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import { MobilePage } from "../../app/layouts/MobilePage";

export function Preparedness() {
  const location = useLocation();
  const volunteer = location.pathname.startsWith("/volunteer/");
  const [stage, setStage] = useState("Before");
  const content: Record<string, string[]> = {
    Before: [
      "Keep medication, identification and essential supplies together.",
      "Know nearby higher ground and follow official evacuation guidance.",
      "Charge your phone and discuss a meeting point with your household.",
    ],
    During: [
      "Avoid entering floodwater on foot or in a vehicle.",
      "Move away from rising water where it is safe to do so.",
      "Follow official instructions. Contact emergency services in immediate danger.",
    ],
    After: [
      "Wait for official advice before returning to affected buildings.",
      "Stay clear of damaged electrical equipment and contaminated water.",
      "Seek appropriate help for injury or illness.",
    ],
  };
  return <MobilePage title="Preparedness" back={volunteer ? "/volunteer/home" : "/"} backLabel="Home">
    <p className="ios-footer-copy">Flood preparedness</p>
    <div className="ios-prepared-segments" aria-label="Flood stage">{Object.keys(content).map(v=><button key={v} aria-pressed={stage===v} onClick={()=>setStage(v)}>{v}</button>)}</div>
    <h2 className="ios-prepared-title">{stage} a flood</h2>
    <ul className="ios-inset-group ios-guidance">{content[stage].map((c,i)=><li key={c}><span aria-hidden="true">{i+1}</span><p>{c}</p></li>)}</ul>
    <Link className="ios-prepared-contact" to={volunteer ? "/volunteer/contacts" : "/contacts"} state={navigationOrigin(location)}>Emergency contacts <ChevronRight size={18}/></Link>
    <p className="ios-footer-copy">General draft guidance. Content and official references require verification before release. This is not a recovery or aid application.</p>
  </MobilePage>;
}
