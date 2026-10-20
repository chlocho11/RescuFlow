import { useState } from "react";
import { approximateArea } from "../../../../dev-mocks/scenario";
import { useScenario } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import { MissionRow } from "../../components/missions/MissionRow";
import {
Empty
} from "../../components/ui";

export function Missions({ activity = false }: { activity?: boolean }) {
  const s = useScenario();
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [sort, setSort] = useState("Priority");
  let requests = s.requests.filter((r) =>
    activity ? r.volunteerId === "V-018" : r.status === "Approved",
  );
  requests = requests.filter(
    (r) =>
      `${r.id} ${r.volunteerId === "V-018" ? r.area : approximateArea(r.area)}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (priority === "All" || s.priorities[r.id]?.category === priority),
  );
  requests.sort((a, b) =>
    sort === "Newest"
      ? b.created.localeCompare(a.created)
      : (s.priorities[a.id]?.category === "High" ? -1 : 1) -
        (s.priorities[b.id]?.category === "High" ? -1 : 1),
  );
  return (
    <MobilePage title={activity?"Activity":"Missions"} large back="/volunteer/home" backLabel="Home">
      <p className="ios-footer-copy">{activity?"Your current and completed assignments.":"Admin-approved cases. Review details before accepting."}</p>
      <div className="ios-missions">
      <div className="rf-toolbar">
        <input
          aria-label="Search missions"
          placeholder="Search area or request ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Mission priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          {["All", "High", "Medium", "Low"].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select
          aria-label="Sort missions"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option>Priority</option>
          <option>Newest</option>
        </select>
      </div>
      <p className="ios-mission-count">{requests.length} {activity?(requests.length===1?"assignment":"assignments"):(requests.length===1?"mission available":"missions available")}</p>
      <div className="ios-inset-group">
      {requests.length ? (
        requests.map((r) => (
          <MissionRow key={r.id} request={r}/>
        ))
      ) : (
        <Empty title="No matching missions">
          Try another filter or check back after Admin approval.
        </Empty>
      )}
      </div></div>
    </MobilePage>
  );
}
