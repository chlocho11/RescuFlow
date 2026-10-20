import {
useScenario
} from "../../../user-web/src/app/context";
import {
Empty,
Heading
} from "../../../user-web/src/components/ui";

export function AdminActivity() {
  const s=useScenario();
  return <div className="admin-request-queue admin-activity"><Heading title="Operational activity" subtitle="Local scenario events. This is not a secure backend audit log."/><section className="admin-queue-surface"><header className="admin-activity-header"><h2>Recent events</h2><span>{Math.min(s.audit.length,100)} shown</span></header><div className="rf-table-wrap"><table className="rf-table"><caption className="rf-sr">Most recent local scenario events</caption><thead><tr><th>Event</th><th>Recorded at (MYT)</th></tr></thead><tbody>{s.audit.slice(0,100).map((event,i)=><tr key={`${event.time}-${i}`}><td>{event.text}</td><td><time dateTime={event.time}>{new Date(event.time).toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</time></td></tr>)}</tbody></table>{s.audit.length===0&&<Empty title="No activity yet">Scenario actions will appear here.</Empty>}</div></section></div>;
}
