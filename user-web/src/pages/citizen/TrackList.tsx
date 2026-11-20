import { missionStatusLabel } from "../../components/missionStatusLabel";
import { useState } from "react";
import { ChevronRight, ClipboardList } from "lucide-react";
import { Link } from "react-router";
import { requestTime } from "./trackingData";
import type { TrackingRecord } from "./trackingData";
export function TrackList({ records, onOpen, rescuePath = "/sos" }: { records: TrackingRecord[]; onOpen(record: TrackingRecord): void; rescuePath?: string }) {
  const [filter, setFilter] = useState("All");
  const visible = records.filter(record => filter === "All" || (filter === "Active" ? !["Completed", "Rejected", "Cancelled"].includes(record.status) : filter === "Completed" ? record.status === "Completed" : record.status === "Rejected"));
  return <>
    <div className="track-filters" role="group" aria-label="Request filters">{["All", "Active", "Completed", "Rejected"].map(value => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}</div>
    {visible.length ? <div className="track-requests">{visible.map(record => <button type="button" className="track-request-row" key={record.reference} onClick={() => onOpen(record)}>
      <span><strong>{record.title}</strong><small>{record.area}</small><small>Submitted {requestTime(record.submittedAt)}</small></span><span className={`track-status is-${record.status.toLowerCase().replaceAll(" ", "-")}`}>{record.status === "Approved" ? "Awaiting Volunteer" : record.status === "Rejected" ? "Not approved" : missionStatusLabel(record.status)}</span><ChevronRight size={18} />
    </button>)}</div> : <div className="track-empty"><ClipboardList size={36} /><h2>{filter === "All" || filter === "Active" ? "No active request" : "No matching requests"}</h2><p>Your submitted rescue requests will appear here.</p><Link className="sos-submit" to={rescuePath}>Request rescue</Link></div>}
  </>;
}
