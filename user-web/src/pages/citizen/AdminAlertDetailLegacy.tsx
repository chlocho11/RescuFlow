import { Link,useParams } from "react-router";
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
Heading,
Section
} from "../../components/ui";

export function AdminAlertDetailLegacy({ admin = false }: { admin?: boolean }) {
  const { id = "" } = useParams();
  const s = useScenario();
  const { run, session } = useSession();
  const n = citizenNotifications(s).find((n) => `update-${n.id}` === id);
  const a = awareness.find((a) => a.id === id);
  if (n && session?.role === "citizen")
    return (
      <MobilePage title="Rescue update" back="/alerts" backLabel="Alerts" desktop={admin}>
        <div className={admin?undefined:"ios-alert-detail"}><h2>{n.title}</h2>
        <p>{n.detail}</p>
        <p>{timeLabel(n.time)} MYT</p>
        <button
          className="rf-button secondary"
          onClick={() => run({ type: "read", id: n.id })}
        >
          {n.read ? "Marked as read" : "Mark as read"}
        </button>
        <Link className="rf-button primary" to={`/requests/${n.requestId}`}>
          View request
        </Link>
        </div>
      </MobilePage>
    );
  return a ? (
    <MobilePage title="Alert details" back="/alerts" backLabel="Alerts" desktop={admin}>
      <div className={admin?undefined:"ios-alert-detail"}>{admin?<Heading title={a.title} back="/alerts" />:<h2>{a.title}</h2>}
      <Badge>{a.status}</Badge>
      <Section
        title={
          a.kind === "warning" ? "Warning information" : "Observation context"
        }
      >
        <p>{a.summary}</p>
        <p className="rf-note">{a.meta}</p>
        <p>
          All values are synthetic examples for design validation. Consult
          verified official information before making real decisions.
        </p>
        <Link
          className="rf-button secondary"
          to={admin ? "/operations" : "/map"}
        >
          View map
        </Link>
      </Section>
      </div>
    </MobilePage>
  ) : (
    <Empty title="Alert unavailable">
      Return to <Link to="/alerts">Alerts</Link>.
    </Empty>
  );
}

