import {
Database
} from "lucide-react";
import {
Link
} from "react-router";
import {
useScenario
} from "../../../user-web/src/app/context";
import { MapView } from "../../../user-web/src/components/maps/MapView";
import {
Badge,
Heading
} from "../../../user-web/src/components/ui";

export function LiveOperations() {
  const s = useScenario();
  return (
    <div className="admin-operations">
      <div className="rf-ops-heading">
        <Heading
          title="Live Operations"
          subtitle="Map-centred situational awareness · Synthetic scenario"
        />
        <Link className="rf-data-health" to="/sources">
          <Database size={18} />
          Data Health{" "}
          <Badge>
            {s.sources.filter((s) => s.status === "Healthy").length} healthy
          </Badge>
          <Badge>
            {s.sources.filter((s) => s.status === "Error").length} error
          </Badge>
        </Link>
      </div>
      <div className="admin-operations-stage"><MapView role="admin" /><aside className="admin-operations-queue"><header><h2>Active assignments</h2><p>Confirmed mission status</p></header>{s.requests.filter(r=>["Assigned","En route","Assistance in progress"].includes(r.status)).map(r=><Link to={`/missions/${r.id}`} key={r.id}><strong>{r.id}</strong><Badge>{r.status}</Badge><span>{r.area}</span><small>{r.people} people reported</small></Link>)}<footer>Positions and mission status are separate records. Map positions are synthetic.</footer></aside></div>
      <div className="rf-ops-foot">
        <span>
          Synthetic latest positions only · Foreground reporting not connected
        </span>
        <Link to="/missions">Open mission queue</Link>
      </div>
    </div>
  );
}
