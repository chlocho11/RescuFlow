import { useState } from "react";
import {
Link
} from "react-router";
import {
useScenario
} from "../../../user-web/src/app/context";
import {
Badge,
Heading
} from "../../../user-web/src/components/ui";

export function Sources() {
  const s = useScenario();
  const [filter, setFilter] = useState("All");
  return (
    <div className="admin-request-queue admin-source-queue">
      <Heading
        title="Data Sources"
        subtitle="Retrieval health and actual data freshness are different signals."
      />
      <section className="admin-queue-surface" aria-label="External source health">
      <div className="rf-toolbar">
        <select
          aria-label="Source health"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {[
            "All",
            "Healthy",
            "Delayed",
            "Error",
            "Unavailable",
            "Disabled",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <p className="rf-meta">
          Proposed sources and methods · Integration access not verified
        </p>
      </div>
      <div className="rf-table-wrap">
        <table className="rf-table rf-sources"><caption className="rf-sr">Source retrieval health and distinct freshness timestamps</caption>
          <thead>
            <tr>
              <th>Source / data</th>
              <th>Method</th>
              <th>Last checked</th>
              <th>Last successful sync</th>
              <th>Latest source data</th>
              <th>Expected cadence</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {s.sources
              .filter((v) => filter === "All" || filter === v.status)
              .map((v) => (
                <tr key={v.id}>
                  <td>
                    <Link to={`/sources/${v.id}`}>{v.provider}</Link>
                    <small>{v.type}</small>
                  </td>
                  <td>{v.method}</td>
                  <td>{v.checked} MYT</td>
                  <td>{v.synced} MYT</td>
                  <td>{v.dataTime} MYT</td>
                  <td>{v.frequency}</td>
                  <td>
                    <Badge>{v.status}</Badge>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      </section>
      <p className="rf-note">
        All telemetry is illustrative. A successful check can still return stale
        source data. No external requests are made.
      </p>
    </div>
  );
}
