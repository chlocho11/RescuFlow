import {
TriangleAlert
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { awareness } from "../../../../dev-mocks/awareness";
import {
citizenNotifications,
timeLabel,
} from "../../../../dev-mocks/scenario";
import { useScenario,useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import {
Badge,
Empty,
Heading
} from "../../components/ui";

export function AdminAlertsLegacy({ admin = false }: { admin?: boolean }) {
  const s = useScenario();
  const { session } = useSession();
  const [tab, setTab] = useState("Flood & Weather");
  const [search, setSearch] = useState("");
  const updates = (admin ? s.notifications : citizenNotifications(s)).filter(
    (n) =>
      `${n.title} ${n.detail}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <MobilePage title="Alerts" large desktop={admin}>
      <div className={admin?undefined:"ios-alerts"}>
      {admin && <Heading
        title="Alerts"
        subtitle="Warnings, source context and rescue updates."
      />}
      <div className="rf-toolbar">
        <div className="rf-segments">
          {["Flood & Weather", "Rescue Updates"].map((v) => (
            <button key={v} aria-pressed={tab === v} onClick={() => setTab(v)}>
              {v}
            </button>
          ))}
        </div>
        <input
          aria-label="Search alerts"
          placeholder="Search alerts"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {tab === "Flood & Weather" ? (
        awareness
          .filter(
            (a) =>
              a.kind === "warning" &&
              a.title.toLowerCase().includes(search.toLowerCase()),
          )
          .map((a) => (
            <Link className="rf-alert-row" to={`/alerts/${a.id}`} key={a.id}>
              <TriangleAlert />
              <div>
                <Badge>Official warning example</Badge>
                <h2>{a.title}</h2>
                <p>{a.summary}</p>
                <small>{a.meta}</small>
              </div>
            </Link>
          ))
      ) : session?.role === "citizen" || admin ? (
        updates.length ? (
          updates.map((n) => (
            <Link
              className={`rf-list-row ${n.read ? "" : "unread"}`}
              key={n.id}
              to={admin ? `/sos/${n.requestId}` : `/alerts/update-${n.id}`}
            >
              <span>
                <strong>{n.title}</strong>
                <small>
                  {n.detail} · {timeLabel(n.time)} MYT
                </small>
              </span>
              <Badge>{n.read ? "Read" : "New"}</Badge>
            </Link>
          ))
        ) : (
          <Empty title="No rescue updates yet">
            Updates will appear as requests move through the rescue workflow.
          </Empty>
        )
      ) : (
        <Empty title="Your personal updates">
          <Link to="/login?returnTo=/alerts">Sign in</Link> to see rescue
          updates.
        </Empty>
      )}
      </div>
    </MobilePage>
  );
}

