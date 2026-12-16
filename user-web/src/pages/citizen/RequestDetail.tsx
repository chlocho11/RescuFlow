// UI component for Request Detail.
import { useState } from "react";
import { Link, useParams } from "react-router";
import { useScenario, useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import {
  Badge,
  Dialog,
  Empty,
  LocationStatus,
  RequestFacts,
  Section,
  Timeline,
} from "../../components/ui";

// Handles Request Detail for this feature.
export function RequestDetail() {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const [cancel, setCancel] = useState(false);
  const r = s.requests.find((r) => r.id === id && r.citizenId === "C-001");
  if (!r)
    return (
      <Empty title="Request not found">
        Return to <Link to="/track">your requests</Link>.
      </Empty>
    );
  const v = s.volunteers.find((v) => v.id === r.volunteerId);
  return (
    <MobilePage title="Rescue details" back="/track" backLabel="Track">
      <div className="ios-request-summary">
        <p>{r.id}</p>
        <h2>{r.area}</h2>
        <Badge>{r.status}</Badge>
      </div>
      <div className="ios-request-content">
        <Section title="Rescue progress">
          <Timeline request={r} />
          {r.status === "Approved" && (
            <p>Approved and awaiting an available Volunteer.</p>
          )}
          {r.note && <p className="rf-note">Review note: {r.note}</p>}
        </Section>
        {v && (
          <Section title="Assigned Volunteer">
            <div className="rf-person">
              <span className="rf-avatar">
                {v.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </span>
              <div>
                <h3>{v.name}</h3>
                <small>{v.id} · Assigned to this request</small>
              </div>
            </div>
            <LocationStatus requestId={r.id} />
            <Link className="ios-request-message" to={`/chat/${r.id}`}>
              Message Volunteer
            </Link>
          </Section>
        )}
        <details className="ios-original-report">
          <summary>Your original submission</summary>
          <RequestFacts request={r} />
          <p className="rf-description">{r.description}</p>
          {r.photoNames.length > 0 && (
            <p>Selected filenames: {r.photoNames.join(", ")}</p>
          )}
        </details>
      </div>
      {["Under review", "Approved"].includes(r.status) && (
        <button className="rf-button secondary" onClick={() => setCancel(true)}>
          Cancel request
        </button>
      )}
      {cancel && (
        <Dialog title="Cancel this request?" onClose={() => setCancel(false)}>
          <p>
            Cancellation is available before assignment. This changes your local
            scenario only.
          </p>
          <button
            className="rf-button emergency"
            onClick={async () => {
              await run({ type: "cancel", id: r.id });
              setCancel(false);
            }}
          >
            Confirm cancellation
          </button>
        </Dialog>
      )}
    </MobilePage>
  );
}
