import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Radio, Users } from "lucide-react";
import { Link } from "react-router";
import { PriorityBadge } from "../features/ai/PriorityReview";
import { loadSelangorWaterLevels } from "../../../user-web/src/components/maps/selangorWaterLevels";
import type { CitizenMapRecord } from "../../../user-web/src/components/maps/citizenMapData";
import type { DashboardCase } from "./OperationsDashboard";
import { formatAdminDateTime } from "./adminDateTime";
import "./DashboardOverview.css";

const priorityOrder = { high: 0, unassessed: 1, medium: 2, low: 3 };
const ongoing = ["assigned", "en_route", "assistance_in_progress"];

export function DashboardOverview({ rows, revision, sampleStations, demo = false }: {
  rows: DashboardCase[]; revision: number; sampleStations?: CitizenMapRecord[]; demo?: boolean;
}) {
  const [stations, setStations] = useState<CitizenMapRecord[] | null>();
  useEffect(() => {
    if (sampleStations) return;
    const controller = new AbortController();
    loadSelangorWaterLevels(controller.signal).then((result) => {
      if (!controller.signal.aborted) setStations(result.riverUnavailable ? null : result.records);
    }).catch(() => { if (!controller.signal.aborted) setStations(null); });
    return () => controller.abort();
  }, [revision, sampleStations]);

  const pending = rows.filter((r) => r.status === "under_review").sort((a, b) =>
    priorityOrder[a.priority_level ?? "unassessed"] - priorityOrder[b.priority_level ?? "unassessed"] || a.received_at.localeCompare(b.received_at));
  const waiting = rows.filter((r) => r.status === "approved");
  const active = rows.filter((r) => ongoing.includes(r.status));
  const completed = rows.filter((r) => r.status === "completed");
  const available = sampleStations ?? stations;
  const fresh = available?.filter((r) => r.waterLevel && r.waterLevel.condition !== "unknown" && Date.now() - Date.parse(r.waterLevel.observedAt ?? "") < 1800000);
  const elevated = fresh?.filter((r) => ["warning", "danger"].includes(r.waterLevel!.condition)).sort((a, b) => Number(b.waterLevel!.condition === "danger") - Number(a.waterLevel!.condition === "danger"));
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
          {pending.slice(0, 4).map((r) => <tr key={r.reference}><td>{demo ? r.original.emergency : <Link to={`/sos/${encodeURIComponent(r.reference)}`}>{r.original.emergency}</Link>}</td><td>{r.original.location.address}</td><td><time dateTime={r.received_at}>{formatAdminDateTime(r.received_at)}</time></td><td><PriorityBadge level={r.priority_level} /></td></tr>)}
        </tbody></table></div>
        {!pending.length && <p className="overview-empty">No SOS reports awaiting review in this view.</p>}
        {pending.length > 4 && <p className="overview-more">Showing 4 of {pending.length} pending reports. Open the queue for all reports.</p>}
      </section>
      <section className="overview-monitoring">
        <header><div><h2>Monitoring</h2><p>Recent classified water observations</p></div>{!demo && <Link to="/monitoring">View data</Link>}</header>
        {elevated?.slice(0, 3).map((r) => <div className="overview-station" key={r.id}><div><strong>{r.title}</strong><small>JPS · {formatAdminDateTime(r.waterLevel!.observedAt!)}</small></div><span data-condition={r.waterLevel!.condition}>{r.waterLevel!.condition}</span></div>)}
        {!elevated?.length && <p className="overview-empty">{available === undefined ? "Loading station readings…" : available === null ? "Station readings unavailable." : fresh?.length ? "No recent stations at warning or danger." : "No recent classified water readings."}</p>}
        {elevated && elevated.length > 3 && <p className="overview-more">{elevated.length - 3} more stations in Monitoring data.</p>}
        <div className="overview-hint"><Clock3 size={16} aria-hidden="true" /><span>Use Monitoring data to review and publish observations.</span></div>
      </section>
    </div>
  </div>;
}
