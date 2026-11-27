import { Backpack, ChevronRight, HeartPulse, Waves } from "lucide-react";
import { useState } from "react";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import { MobilePage } from "../../app/layouts/MobilePage";

const stages = [
  { title: "Before", summary: "Get your household and essentials ready.", Icon: Backpack },
  { title: "During", summary: "Stay safe as water rises.", Icon: Waves },
  { title: "After", summary: "Return and recover safely.", Icon: HeartPulse },
];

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
    <div className="preparedness-cards" role="group" aria-label="Flood stage">{stages.map(({ title, summary, Icon }) => <button key={title} type="button" aria-pressed={stage === title} aria-controls="preparedness-guidance" onClick={() => setStage(title)}>
      <Icon size={25} aria-hidden="true" /><strong>{title}</strong><span>{summary}</span>
    </button>)}</div>
    <section className="preparedness-guidance" id="preparedness-guidance" aria-labelledby="preparedness-stage">
      <h2 className="ios-prepared-title" id="preparedness-stage">{stage} a flood</h2>
      <ul className="ios-inset-group ios-guidance">{content[stage].map((item, index) => <li key={item}><span aria-hidden="true">{index + 1}</span><p>{item}</p></li>)}</ul>
      <Link className="ios-prepared-contact" to={volunteer ? "/volunteer/contacts" : "/contacts"} state={navigationOrigin(location)}>Emergency contacts <ChevronRight size={18} /></Link>
      <p className="ios-footer-copy">General draft guidance. Content and official references require verification before release. This is not a recovery or aid application.</p>
    </section>
  </MobilePage>;
}
