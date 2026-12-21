import { AlertTriangle, CheckCircle2, Radio, Users } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { PriorityBadge } from "../features/ai/PriorityReview";
import type { CitizenMapRecord } from "../../../user-web/src/components/maps/citizenMapData";
import { DashboardWarningsPanel } from "./DashboardWarningsPanel";
import type { DashboardCase } from "./OperationsDashboard";
import { formatAdminDateTime } from "./adminDateTime";
import "./DashboardOverview.css";

const priorityOrder = { high: 0, unassessed: 1, medium: 2, low: 3 };
const ongoing = ["assigned", "en_route", "assistance_in_progress"];

export function DashboardOverview({ rows, revision, demo = false }: {
  rows: DashboardCase[]; revision: number; sampleStations?: CitizenMapRecord[]; demo?: boolean;
}) {
  const navigate = useNavigate();
  const pending = rows.filter((r) => r.status === "under_review").sort((a, b) =>
    priorityOrder[a.priority_level ?? "unassessed"] - priorityOrder[b.priority_level ?? "unassessed"] || a.received_at.localeCompare(b.received_at));
  const waiting = rows.filter((r) => r.status === "approved");
  const active = rows.filter((r) => ongoing.includes(r.status));
  const completed = rows.filter((r) => r.status === "completed");
  const metrics = [
    { label: "Pending SOS", value: pending.length, detail: `${pending.filter((r) => r.priority_level === "high").length} suggested high priority`, to: "/sos", icon: AlertTriangle, tone: "red" },
    { label: "Awaiting volunteer", value: waiting.length, detail: "Approved cases", to: "/operations", icon: Users, tone: "amber" },
    { label: "Active missions", value: active.length, detail: "Assigned and in progress", to: "/missions", icon: Radio, tone: "blue" },
    { label: "Completed", value: completed.length, detail: "In the latest requests", to: "/missions", icon: CheckCircle2, tone: "green" },
  ];
  return <div className="overview-board">
    <p className="overview-caption">{demo ? "Simulated cases and stations" : `Showing the latest ${rows.length} SOS requests${rows.length === 100 ? " (maximum 100)" : ""}.`}</p>
    <div className="overview-metrics">{metrics.map(({ label, value, detail, to, icon: Icon, tone }) => {
      const contents = <><span className="overview-metric-label"><Icon size={19} aria-hidden="true" />{label}</span><strong>{value}</strong><small>{detail}</small></>;
      return demo ? <div className="overview-metric" data-tone={tone} key={label}>{contents}</div> : <Link className="overview-metric" data-tone={tone} to={to} key={label}>{contents}</Link>;
    })}</div>
    <div className="overview-columns">
      <section className="overview-attention">
        <header><div><h2>Needs attention</h2><p>Reports waiting for an Admin decision</p></div>{!demo && <Link to="/sos">View SOS queue</Link>}</header>
        <div className="overview-table-wrap"><table><thead><tr><th>Request</th><th>Location</th><th>Received</th><th>Suggested priority</th></tr></thead><tbody>
          {pending.slice(0, 4).map((r) => <tr key={r.reference} className={demo ? undefined : "admin-clickable-row"} onClick={(event) => { if (!demo && !(event.target as HTMLElement).closest("a,button")) navigate(`/sos/${encodeURIComponent(r.reference)}`); }}><td>{demo ? r.original.emergency : <Link to={`/sos/${encodeURIComponent(r.reference)}`}>{r.original.emergency}</Link>}</td><td>{r.original.location.address}</td><td><time dateTime={r.received_at}>{formatAdminDateTime(r.received_at)}</time></td><td><PriorityBadge level={r.priority_level} /></td></tr>)}
        </tbody></table></div>
        {!pending.length && <p className="overview-empty">No SOS reports awaiting review in this view.</p>}
        {pending.length > 4 && <p className="overview-more">Showing 4 of {pending.length} pending reports. Open the queue for all reports.</p>}
      </section>
      <DashboardWarningsPanel revision={revision} demo={demo} />
    </div>
  </div>;
}
