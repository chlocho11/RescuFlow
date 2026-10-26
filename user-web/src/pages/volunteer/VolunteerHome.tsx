import { ArrowUpRight } from "lucide-react";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import { useScenario } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import { MapView } from "../../components/maps/MapView";
import { MissionRow } from "../../components/missions/MissionRow";
import {
Badge
} from "../../components/ui";

export function VolunteerHome() {
  const s = useScenario();
  const location = useLocation();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  const active = s.requests.find(
    (r) =>
      r.volunteerId === v.id &&
      ["Assigned", "En route", "Assistance in progress"].includes(r.status),
  );
  return <MobilePage title="Home" large back="/" backLabel="Public Home">
    <p className="ios-volunteer-greeting">{v.name} · {v.id} · Approved Volunteer</p>
    <section className="ios-duty-card"><Badge>{active?active.status:"Ready to assist"}</Badge><h2>{active?"Your active mission":"No active assignment"}</h2>{active?<><p>{active.area}<br/>{active.people} people reported · {active.emergency}</p><Link to={`/volunteer/missions/${active.id}`} state={navigationOrigin(location)}>Continue mission<ArrowUpRight size={18}/></Link></>:<p>Review approved missions before accepting. You may have one active mission at a time.</p>}</section>
    <section className="ios-volunteer-section"><header><h2>Available nearby</h2><Link to="/volunteer/missions">All missions</Link></header><div className="ios-inset-group">{s.requests.filter(r=>r.status==="Approved").slice(0,3).map(r=><MissionRow request={r} key={r.id}/>)}</div></section>
    <section className="ios-volunteer-section"><header><h2>Mission map</h2><Link to="/volunteer/map">Explore map</Link></header><div className="ios-inset-group"><MapView role="volunteer" compact/></div></section>
    <section className="ios-volunteer-section"><header><h2>Recent activity</h2><Link to="/volunteer/activity">View all</Link></header><div className="ios-inset-group">{s.requests.filter(r=>r.volunteerId===v.id&&r.status==="Completed").map(r=><MissionRow request={r} key={r.id}/>)}</div></section>
  </MobilePage>;
}
