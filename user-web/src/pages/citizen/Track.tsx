import {
ChevronRight,
ShieldCheck
} from "lucide-react";
import { Link } from "react-router";
import {
timeLabel
} from "../../../../dev-mocks/scenario";
import { useScenario } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import {
Badge
} from "../../components/ui";

export function Track() {
  const s = useScenario();
  const mine = s.requests.filter((r) => r.citizenId === "C-001");
  const active = mine.filter(
    (r) => !["Completed", "Rejected", "Cancelled"].includes(r.status),
  );
  return <MobilePage title="Track" large>
    <div className="ios-track-list"><h2>Active request</h2><div className="ios-inset-group">{active.length?active.map(r=><Link className="ios-track-row" to={`/requests/${r.id}`} key={r.id}><span className="ios-track-status"><ShieldCheck size={22}/></span><span><strong>{r.area}</strong><small>{r.id} · {r.people} people reported</small><Badge>{r.status}</Badge></span><ChevronRight size={18}/></Link>):<div className="ios-track-empty"><ShieldCheck size={30}/><h3>No active request</h3><p>If you need help due to flooding, <Link to="/sos">request rescue</Link>.</p></div>}</div>
    <h2>Previous requests</h2><div className="ios-inset-group">{mine.filter(r=>!active.includes(r)).map(r=><Link className="ios-track-row previous" to={`/requests/${r.id}`} key={r.id}><span className="ios-track-status"><ShieldCheck size={22}/></span><span><strong>{r.area}</strong><small>{r.id} · {timeLabel(r.created)} MYT</small><Badge>{r.status}</Badge></span><ChevronRight size={18}/></Link>)}</div></div>
  </MobilePage>;
}
