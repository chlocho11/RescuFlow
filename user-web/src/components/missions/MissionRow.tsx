import { ChevronRight,MapPin } from "lucide-react";
import { Link } from "react-router";
import type { Request } from "../../../../dev-mocks/scenario";
import { approximateArea,timeLabel } from "../../../../dev-mocks/scenario";
import { useScenario } from "../../app/context";
import { Badge } from "../ui";







export function MissionRow({request:r}:{request:Request}) {
  const s=useScenario();
  return <Link className="ios-mission-row" to={`/volunteer/missions/${r.id}`}><span className="ios-mission-pin"><MapPin size={20}/></span><span><strong>{r.volunteerId==="V-018"?r.area:approximateArea(r.area)}</strong><small>{r.id} · {r.people} people reported</small><small>{r.emergency}</small><span className="ios-mission-meta"><Badge>{s.priorities[r.id]?.category||"Unassessed"}</Badge><span>{r.status} · {timeLabel(r.created)} MYT</span></span></span><ChevronRight size={17}/></Link>;
}
