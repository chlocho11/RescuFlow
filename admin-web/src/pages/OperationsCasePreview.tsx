import { Link } from "react-router";
import { X } from "lucide-react";
import type { RescueParticipant } from "../../../user-web/src/features/live-location/ShareRescueLocation";
import { formatAdminTime } from "./adminDateTime";

type Position = {
  reference: string;
  participant: RescueParticipant;
  accuracy: number;
  latitude: number;
  longitude: number;
  observed_at: string;
};

export function OperationsCasePreview({
  reference,
  emergency,
  status,
  statusLabel,
  priority,
  address,
  people,
  volunteerName,
  locations,
  feedUnavailable,
  isStale,
  followedParticipant,
  onClose,
  onFollow,
}: {
  reference: string;
  emergency: string;
  status: string;
  statusLabel: string;
  priority?: string | null;
  address: string;
  people: number | "";
  volunteerName?: string;
  locations: Position[];
  feedUnavailable: boolean;
  isStale: (location: Position) => boolean;
  followedParticipant?: RescueParticipant;
  onClose: () => void;
  onFollow: (participant: RescueParticipant) => void;
}) {
  const isAwaitingVolunteer = status === "approved";

  return (
    <aside className="admin-case-detail admin-ops-case-preview" aria-label="Rescue overview">
      <header className="admin-ops-preview-heading">
        <h2>Rescue overview</h2>
        <button type="button" onClick={onClose} aria-label="Close rescue overview">
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <h3>{emergency}</h3>
      <div className="admin-ops-preview-badges">
        <span className="admin-status" data-status={status} aria-live="polite">
          {statusLabel}
        </span>
        <span className="admin-ops-preview-priority">
          Priority: {priority || "Unassessed"}
        </span>
      </div>
      <dl className="admin-ops-preview-facts">
        <div>
          <dt>SOS location</dt>
          <dd>{address}</dd>
        </div>
        <div>
          <dt>People reported</dt>
          <dd>{people === "" ? "Not provided" : people}</dd>
        </div>
        <div>
          <dt>Volunteer</dt>
          <dd>
            {isAwaitingVolunteer
              ? "Awaiting acceptance"
              : volunteerName || "Assigned; name unavailable"}
          </dd>
        </div>
        <div>
          <dt>Reference</dt>
          <dd>{reference}</dd>
        </div>
      </dl>
      <section className="admin-ops-preview-gps" aria-label="GPS overview">
        <h3>Shared GPS</h3>
        {feedUnavailable && (
          <p role="status">Location feed unavailable. Showing saved fixes.</p>
        )}
        {(["volunteer", "citizen"] as const).map((participant) => {
          const fix = locations.find(
            (location) => location.participant === participant,
          );
          const label = participant === "volunteer" ? "Volunteer" : "Citizen";
          return (
            <div className="admin-ops-preview-fix" key={participant}>
              <div>
                <strong>{label}</strong>
                {fix ? (
                  <small>
                    {isStale(fix) ? "Stale" : "Recent"} ·{" "}
                    {formatAdminTime(fix.observed_at)} MYT · ±
                    {Math.round(fix.accuracy)} m
                  </small>
                ) : (
                  <small>
                    {isAwaitingVolunteer && participant === "volunteer"
                      ? "Awaiting assignment"
                      : "No location shared"}
                  </small>
                )}
              </div>
              {fix && (
                <button
                  type="button"
                  aria-pressed={followedParticipant === participant}
                  onClick={() => onFollow(participant)}
                >
                  {followedParticipant === participant ? "Stop following" : "Follow"}
                </button>
              )}
            </div>
          );
        })}
      </section>
      <Link
        className="admin-ops-open-mission"
        to={
          isAwaitingVolunteer
            ? `/sos/${encodeURIComponent(reference)}`
            : `/missions/${encodeURIComponent(reference)}`
        }
      >
        {isAwaitingVolunteer ? "Open SOS record" : "Open mission"}
      </Link>
    </aside>
  );
}
