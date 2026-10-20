import { useState } from "react";
import {
Link
} from "react-router";
import { timeLabel } from "../../../dev-mocks/scenario";
import {
useScenario
} from "../../../user-web/src/app/context";
import {
Badge,
Empty,
Heading
} from "../../../user-web/src/components/ui";

export function Requests({ missions = false }: { missions?: boolean }) {
  const s = useScenario();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const filtered = s.requests.filter(
    (r) =>
      (!missions ||
        !["Under review", "Rejected", "Cancelled"].includes(r.status)) &&
      (status === "All" || r.status === status) &&
      `${r.id} ${r.area} ${r.name}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <div className="admin-request-queue">
      <Heading
        title={missions ? "Missions" : "SOS Requests"}
        subtitle={
          missions
            ? "Assignment and rescue progress across the operation."
            : "Review original submissions separately from AI interpretation."
        }
      />
      <section className="admin-queue-surface" aria-label={missions?"Mission queue":"SOS review queue"}>
      <div className="rf-toolbar">
        <input
          aria-label="Search requests"
          placeholder="Search ID, area or name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Request status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {[
            "All",
            ...(missions
              ? [
                  "Approved",
                  "Assigned",
                  "En route",
                  "Assistance in progress",
                  "Completed",
                ]
              : [
                  "Under review",
                  "Approved",
                  "Assigned",
                  "En route",
                  "Assistance in progress",
                  "Completed",
                  "Rejected",
                  "Cancelled",
                ]),
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <span className="rf-result-count">{filtered.length} {filtered.length===1?"record":"records"}</span>
      </div>
      <div className="rf-table-wrap">
        <table className="rf-table"><caption className="rf-sr">{missions?"Mission assignments and progress":"SOS submissions for human review"}</caption>
          <thead>
            <tr>
              <th>Request</th>
              <th>Area / situation</th>
              <th>People</th>
              <th>Priority</th>
              <th>Status</th>
              <th>{missions ? "Volunteer" : "Received"}</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.id}</strong>
                </td>
                <td>
                  {r.area}
                  <small>{r.emergency}</small>
                </td>
                <td>{r.people}</td>
                <td>
                  <Badge>{s.priorities[r.id]?.category || "Unassessed"}</Badge>
                </td>
                <td>
                  <Badge>{r.status}</Badge>
                </td>
                <td>
                  {missions
                    ? r.volunteerId || "Awaiting claim"
                    : `${timeLabel(r.created)} MYT`}
                </td>
                <td>
                  <Link to={`/${missions ? "missions" : "sos"}/${r.id}`}>
                    {missions ? "Open" : "Review"}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <Empty title="No matching records">
            Adjust the filters or submit a Citizen SOS.
          </Empty>
        )}
      </div>
      </section>
    </div>
  );
}
