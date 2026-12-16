// UI component for Tracking Detail.
import { missionStatusLabel } from "../../components/missionStatusLabel";
import { StatusTimeline } from "../../components/StatusTimeline";
import { useState, type ReactNode } from "react";
import { RescueCommunication } from "../../features/rescue-communication/RescueCommunication";
import { ReportContact } from "./ReportContact";
import { ReportPhotos } from "./ReportPhotos";
import { Dialog } from "../../components/ui";
import { canRequestCancellation, requestTime } from "./trackingData";
import type { TrackingRecord } from "./trackingData";
import { RescueRouteEstimate } from "../../features/live-location/RescueRouteEstimate";
// Handles Tracking Detail for this feature.
export function TrackingDetail({
  record,
  onCancel,
  locationSharing,
}: {
  record: TrackingRecord;
  onCancel?(): Promise<void>;
  locationSharing?: ReactNode;
}) {
  const [cancel, setCancel] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const assigned = [
    "Assigned",
    "En route",
    "Assistance in progress",
    "Completed",
  ].includes(record.status);
  const finished = record.status === "Completed";
  const title =
    record.status === "Approved"
      ? "Awaiting a Volunteer"
      : record.status === "Rejected"
        ? "Not approved"
        : record.status === "En route"
          ? "Volunteer on the way"
          : record.status === "Completed"
            ? "Rescue completed"
            : record.status;
  const nextStages =
    record.status === "Under review"
      ? ["Admin review", "Assigned"]
      : record.status === "Approved"
        ? ["Assigned"]
        : [];
  const events = [
    ...record.history,
    ...nextStages
      .filter((label) => !record.history.some((event) => event.label === label))
      .map((label) => ({ label, at: undefined })),
  ];
  return (
    <article className="tracking-detail">
      <section className="track-summary-card">
        <div className="track-case-heading">
          <h2>{record.title || title}</h2>
          <span
            className={`track-status is-${record.status.toLowerCase().replaceAll(" ", "-")}`}
          >
            {record.status === "Approved"
              ? "Awaiting a Volunteer"
              : record.status === "Rejected"
                ? "Not approved"
                : missionStatusLabel(record.status)}
          </span>
        </div>
        <p className="track-case-meta">
          Submitted {requestTime(record.submittedAt)} · {record.area}
        </p>
      </section>
      {assigned && !finished && (
        <RescueRouteEstimate
          reference={record.reference}
          pickup={record.original.point}
          enabled={!!locationSharing}
        />
      )}
      {locationSharing}
      <StatusTimeline events={events} formatTime={requestTime} />
      {assigned && record.volunteer && (
        <section className="track-volunteer">
          <h3>Your Volunteer</h3>
          <div className="track-volunteer-person">
            <span aria-hidden="true">
              {record.volunteer.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
            </span>
            <div>
              <strong>{record.volunteer.name}</strong>
              {record.volunteer.operationalId && (
                <p>Volunteer ID: {record.volunteer.operationalId}</p>
              )}
            </div>
            <RescueCommunication
              mode="actions"
              reference={record.reference}
              completed={finished}
            />
          </div>
        </section>
      )}
      {record.reviewNote && (
        <section className="tracking-white-box">
          <h3>Review note</h3>
          <p>{record.reviewNote}</p>
        </section>
      )}
      {assigned && !record.volunteer && (
        <RescueCommunication
          reference={record.reference}
          completed={finished}
        />
      )}
      <details className="tracking-white-box tracking-original">
        <summary>Your original submission</summary>
        <dl>
          <div>
            <dt>Reference</dt>
            <dd>{record.reference}</dd>
          </div>
          <div>
            <dt>Area</dt>
            <dd>{record.area}</dd>
          </div>
          <div>
            <dt>People reported</dt>
            <dd>{record.original.people}</dd>
          </div>
          <div>
            <dt>Emergency</dt>
            <dd>{record.original.emergency}</dd>
          </div>
          <div>
            <dt>Water level</dt>
            <dd>{record.original.waterLevel}</dd>
          </div>
          <div>
            <dt>Extra help</dt>
            <dd>{record.original.extraHelp.join(", ") || "Not specified"}</dd>
          </div>
          {record.original.reportedUrgency && (
            <div>
              <dt>Your assessment</dt>
              <dd>{record.original.reportedUrgency} (reported)</dd>
            </div>
          )}
        </dl>
        <p className="sos-original-description">
          {record.original.description}
        </p>
        <h3>Photos</h3>
        <ReportPhotos photos={record.photos} />
        <ReportContact value={record.contact} headingLevel={3} />
      </details>
      {onCancel && canRequestCancellation(record.status) && (
        <button
          className="track-cancel-button"
          type="button"
          onClick={() => {
            setError("");
            setCancel(true);
          }}
        >
          Cancel request
        </button>
      )}
      {onCancel && cancel && (
        <Dialog
          title="Cancel this request?"
          onClose={() => {
            if (!busy) setCancel(false);
          }}
        >
          <div className="track-cancel-content">
            <p>
              Cancel only if you no longer need help. Cancellation is allowed
              before assignment.
            </p>
            {error && (
              <p className="sos-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              className="sos-submit"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await onCancel();
                  setCancel(false);
                } catch (issue) {
                  setError(
                    issue instanceof Error
                      ? issue.message
                      : "Cancellation could not be confirmed. The request status has not changed.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Cancelling…" : "Confirm cancellation"}
            </button>
            <button
              type="button"
              className="sos-secondary"
              disabled={busy}
              onClick={() => setCancel(false)}
            >
              Keep request
            </button>
          </div>
        </Dialog>
      )}
    </article>
  );
}
