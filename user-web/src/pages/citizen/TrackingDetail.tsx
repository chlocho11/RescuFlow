import { missionStatusLabel } from "../../components/missionStatusLabel";
import { StatusTimeline } from "../../components/StatusTimeline";
import { useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { ReportContact } from "./ReportContact";
import { ReportPhotos } from "./ReportPhotos";
import { Dialog } from "../../components/ui";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { canRequestCancellation, requestTime } from "./trackingData";
import type { TrackingRecord } from "./trackingData";
export function TrackingDetail({ record, onCancel }: { record: TrackingRecord; onCancel?(): Promise<void> }) {
  const [cancel, setCancel] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [conversation, setConversation] = useState(false), [contact, setContact] = useState(false);
  const assigned = !!record.volunteer && ["Assigned", "En route", "Assistance in progress", "Completed"].includes(record.status);
  const finished = record.status === "Completed";
  const title = record.status === "Approved" ? "Awaiting a Volunteer" : record.status === "Rejected" ? "Not approved" : record.status === "En route" ? "Volunteer on the way" : record.status === "Completed" ? "Rescue completed" : record.status;
  const lastPosition = record.volunteer?.position;
  const mapItems = [
    ...(record.original.point ? [{ id: "rescue", title: "Rescue location", kind: "case" as const, position: record.original.point, summary: "", meta: "", status: "Reported", sample: false }] : []),
    ...(lastPosition ? [{ id: "volunteer", title: "Last reported Volunteer position", kind: "volunteer" as const, position: lastPosition.point, summary: "", meta: "", status: "Last reported", sample: false }] : []),
  ];
  const nextStages = record.status === "Under review" ? ["Admin review", "Assigned"] : record.status === "Approved" ? ["Assigned"] : [];
  const events = [...record.history, ...nextStages.filter(label => !record.history.some(event => event.label === label)).map(label => ({ label, at: undefined }))];
  return <article className="tracking-detail">
    <small className="track-reference">Reference: {record.reference}</small><span className={`track-status is-${record.status.toLowerCase().replaceAll(" ", "-")}`}>{record.status === "Approved" ? "Awaiting a Volunteer" : record.status === "Rejected" ? "Not approved" : missionStatusLabel(record.status)}</span>
    <h2>{title}</h2>
    {record.status === "Under review" && <p>Your request was received. An Admin will review it.</p>}
    {record.status === "Approved" && <p>An Admin approved your request. A Volunteer has not been assigned yet.</p>}
    {record.status === "Assigned" && <p>A Volunteer accepted your request.</p>}
    {record.reviewNote && <section className="tracking-white-box"><h3>Review note</h3><p>{record.reviewNote}</p></section>}
    {assigned && !finished && <section className="tracking-white-box">
      {lastPosition ? <><div className="sos-location-map tracking-map"><GoogleBasemap items={mapItems} onSelect={() => {}} zoom={14} center={record.original.point || lastPosition.point} mapLabel="Rescue and last reported Volunteer position" publicMarkers /></div><small className="track-position-freshness">Last position reported {requestTime(lastPosition.observedAt)}{lastPosition.accuracy !== undefined ? ` · Accuracy ±${Math.round(lastPosition.accuracy)} m` : ""}</small></> : <p>No Volunteer position report is available.</p>}
    </section>}
    {assigned && record.volunteer && <section className="tracking-white-box"><h3>Your Volunteer</h3><div className="tracking-volunteer"><span className="tracking-avatar">{record.volunteer.name.split(" ").map(word => word[0]).slice(0, 2).join("")}</span><span><strong>{record.volunteer.name}</strong><small>{record.volunteer.operationalId}</small></span></div><div className="tracking-contact-actions"><button type="button" onClick={() => setConversation(true)}><MessageCircle size={17} />{finished ? "View conversation" : "Message"}</button>{!finished && <button type="button" onClick={() => setContact(true)}><Phone size={17} />Contact</button>}</div></section>}
    <StatusTimeline events={events} formatTime={requestTime} />
    <details className="tracking-white-box tracking-original"><summary>Your original submission</summary><dl><div><dt>Area</dt><dd>{record.area}</dd></div><div><dt>People reported</dt><dd>{record.original.people}</dd></div><div><dt>Emergency</dt><dd>{record.original.emergency}</dd></div><div><dt>Water level</dt><dd>{record.original.waterLevel}</dd></div><div><dt>Extra help</dt><dd>{record.original.extraHelp.join(", ") || "Not specified"}</dd></div>{record.original.reportedUrgency && <div><dt>Your assessment</dt><dd>{record.original.reportedUrgency} (reported)</dd></div>}</dl><p className="sos-original-description">{record.original.description}</p><h3>Photos</h3><ReportPhotos photos={record.photos} /><ReportContact value={record.contact} headingLevel={3} /></details>
    {onCancel && canRequestCancellation(record.status) && <button className="track-cancel-button" type="button" onClick={() => { setError(""); setCancel(true); }}>Cancel request</button>}
    {onCancel && cancel && <Dialog title="Cancel this request?" onClose={() => { if (!busy) setCancel(false); }}><div className="track-cancel-content"><p>Cancel only if you no longer need help. Cancellation is allowed before assignment.</p>{error && <p className="sos-error" role="alert">{error}</p>}<button type="button" className="sos-submit" disabled={busy} onClick={async () => { setBusy(true); setError(""); try { await onCancel(); setCancel(false); } catch (issue) { setError(issue instanceof Error ? issue.message : "Cancellation could not be confirmed. The request status has not changed."); } finally { setBusy(false); } }}>{busy ? "Cancelling…" : "Confirm cancellation"}</button><button type="button" className="sos-secondary" disabled={busy} onClick={() => setCancel(false)}>Keep request</button></div></Dialog>}
    {conversation && <Dialog title="Conversation" onClose={() => setConversation(false)}><div className="track-conversation"><p>{finished ? "Read-only after completion." : "Messaging is not connected yet. No message has been sent."}</p><p>Conversation history is unavailable.</p></div></Dialog>}
    {contact && <Dialog title="Contact Volunteer" onClose={() => setContact(false)}><div className="track-conversation"><p>Contact details are unavailable. No call has been placed.</p></div></Dialog>}
  </article>;
}
