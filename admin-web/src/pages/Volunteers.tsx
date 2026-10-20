import { useState } from "react";
import {
Link
} from "react-router";
import {
useScenario
} from "../../../user-web/src/app/context";
import {
Badge,
Empty,
Heading
} from "../../../user-web/src/components/ui";

export function Volunteers() {
  const s = useScenario();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const records = s.volunteers.filter(
    (v) =>
      (filter === "All" || v.status === filter) &&
      `${v.name} ${v.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="admin-request-queue">
      <Heading
        title="Volunteers"
        subtitle="Credential review and operational eligibility."
      />
      <section className="admin-queue-surface" aria-label="Volunteer applications">
      <div className="rf-toolbar">
        <input
          aria-label="Search volunteers"
          placeholder="Search name or ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Volunteer status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Pending", "Approved", "Rejected"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <span className="rf-result-count">{records.length} {records.length===1?"application":"applications"}</span>
      </div>
      <div className="rf-table-wrap">
        <table className="rf-table"><caption className="rf-sr">Volunteer applications and operational eligibility</caption>
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Organisation</th>
              <th>Status</th>
              <th>Identifier</th>
              <th>Review</th>
            </tr>
          </thead>
          <tbody>
            {records.map((v) => (
              <tr key={v.id}>
                <td>
                  <strong>{v.name}</strong>
                  <small>{v.email}</small>
                </td>
                <td>{v.organisation}</td>
                <td>
                  <Badge>{v.status}</Badge>
                </td>
                <td>{v.status === "Approved" ? v.id : "Not issued"}</td>
                <td>
                  <Link to={`/volunteers/${v.id}`}>Open application</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!records.length && (
        <Empty title="No matching applications">
          Try another search or filter.
        </Empty>
      )}
      </section>
    </div>
  );
}
