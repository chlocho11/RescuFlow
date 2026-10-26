import { MapPin } from "lucide-react";
import { useState } from "react";
import { Link,useLocation,useParams } from "react-router";
import { navigationOrigin } from "../../app/navigation";
import { nextStatus } from "../../../../dev-mocks/awareness";
import type { Status } from "../../../../dev-mocks/scenario";
import { approximateArea } from "../../../../dev-mocks/scenario";
import { useScenario,useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import { MapView } from "../../components/maps/MapView";
import {
Badge,
Dialog,
Empty,
LocationStatus,
RequestFacts,
Section,
Timeline,
} from "../../components/ui";

export function MissionDetail() {
  const { id } = useParams();
  const location = useLocation();
  const s = useScenario();
  const { run } = useSession();
  const [confirm, setConfirm] = useState<"claim" | "help" | null>(null);
  const [reason, setReason] = useState(
    "Additional support is needed for safe evacuation.",
  );
  const r = s.requests.find((r) => r.id === id);
  if (!r || ["Under review", "Rejected", "Cancelled"].includes(r.status))
    return (
      <Empty title="Mission unavailable">
        Return to <Link to="/volunteer/missions">available missions</Link>.
      </Empty>
    );
  const mine = r.volunteerId === "V-018";
  const priority = s.priorities[r.id];
  const next = nextStatus[r.status as keyof typeof nextStatus] as
    Status | undefined;
  return (
    <MobilePage title="Mission details" back="/volunteer/missions" backLabel="Missions">
      <div className="ios-request-summary"><p>{r.id}</p><h2>{mine?r.area:approximateArea(r.area)}</h2></div>
      <div className="ios-request-content ios-mission-detail">
      <div className="rf-row-heading">
        <Badge>{r.status}</Badge>
        <Badge>{priority?.category || "Unassessed"}</Badge>
      </div>
      {mine && (          <Section title="Progress">
            <Timeline request={r} />
            {next && (
              <button
                className="rf-button primary"
                onClick={() =>
                  run({ type: "progress", id: r.id, status: next })
                }
              >
                {next === "En route"
                  ? "Start journey · En route"
                  : next === "Assistance in progress"
                    ? "Arrived · Begin assistance"
                    : "Complete mission"}
              </button>
            )}
          </Section>)}
      <Section title="Rescue information">
        <RequestFacts
          request={{
            ...r,
            area: mine ? r.area : approximateArea(r.area),
            vulnerabilities: mine ? r.vulnerabilities : [],
          }}
        />
        {mine ? (
          <>
            <p>{r.description}</p>
            <p>
              Contact: {r.name} · {r.phone}
            </p>
          </>
        ) : (
          <p>
            Private contact and precise rescue details become available after
            assignment.
          </p>
        )}
      </Section>
      <Section title="Priority context">
        <p>
          {priority?.factors.join(". ") ||
            "Assessment is not available. Do not assume low urgency."}
        </p>
        <small>
          {priority?.policy || "Priority policy is not implemented."}
        </small>
      </Section>
      {mine && (
        <>
          <Section title="Mission location">
            <MapView role="volunteer" missionId={r.id} compact />
            <LocationStatus requestId={r.id} />
            <a
              className="rf-button secondary"
              target="_blank"
              rel="noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${r.location.lat},${r.location.lng}`}
            >
              <MapPin size={18} />
              Navigate with Google Maps
            </a>
            <small>Ordinary directions, not flood-safe routing.</small>
          </Section>

          <div className="rf-actions">
            <Link
              className="rf-button secondary"
              to={`/volunteer/chat/${r.id}`} state={navigationOrigin(location)}
            >
              {r.status === "Completed"
                ? "Read mission chat"
                : "Message Citizen"}
            </Link>
            {r.status !== "Completed" && (
              <button
                className="rf-button secondary"
                onClick={() => setConfirm("help")}
              >
                Additional assistance required
              </button>
            )}
          </div>
          {s.escalations.some((e) => e.requestId === r.id) && (
            <p className="rf-note">
              Assistance request recorded for Admin review. No additional
              Volunteer has been dispatched.
            </p>
          )}
        </>
      )}
      {r.status === "Approved" && (
        <button
          className="rf-button primary"
          onClick={() => setConfirm("claim")}
        >
          Accept mission
        </button>
      )}
      {r.volunteerId && !mine && (
        <p className="rf-note">
          This mission has already been assigned to another Volunteer.
        </p>
      )}
      {confirm && (
        <Dialog
          title={
            confirm === "claim"
              ? "Accept this mission?"
              : "Request additional assistance"
          }
          onClose={() => setConfirm(null)}
        >
          {confirm === "claim" ? (
            <>
              <p>
                You will take responsibility for this mission in the local
                scenario. Production acceptance requires a trusted server
                transaction.
              </p>
              <button
                className="rf-button primary"
                onClick={async () => {
                  await run({ type: "claim", id: r.id, volunteerId: "V-018" });
                  setConfirm(null);
                }}
              >
                Confirm acceptance
              </button>
            </>
          ) : (
            <form
              className="rf-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run({ type: "assistance", id: r.id, reason }))
                  setConfirm(null);
              }}
            >
              <label>
                What support is needed?
                <textarea
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <p>
                This escalates to Admin. It does not dispatch another Volunteer.
              </p>
              <button className="rf-button primary">
                Send assistance request
              </button>
            </form>
          )}
        </Dialog>
      )}
      </div>
    </MobilePage>
  );
}
