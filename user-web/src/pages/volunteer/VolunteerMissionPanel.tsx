// UI component for Volunteer Mission Panel.
import { missionStatusLabel } from "../../components/missionStatusLabel";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router";
import { navigationOrigin } from "../../app/navigation";
import { StatusTimeline } from "../../components/StatusTimeline";
import type { ActiveMissionSummary } from "./volunteerHomeData";
const time = new Intl.DateTimeFormat("en-MY", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kuala_Lumpur",
});
// Handles format Time for this feature.
function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Time unavailable"
    : `${time.format(date)} MYT`;
}
// Handles Volunteer Mission Panel for this feature.
export function VolunteerMissionPanel({
  mission,
  onClose,
  openerRef,
}: {
  mission: ActiveMissionSummary | null;
  onClose(): void;
  openerRef: RefObject<HTMLElement | null>;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    navigating = useRef(false);
  const location = useLocation();
  useEffect(() => {
    const opener = openerRef.current,
      overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      document.documentElement.style.overflow = overflow;
      if (!navigating.current)
        requestAnimationFrame(() => {
          if (opener?.isConnected) opener.focus({ preventScroll: true });
        });
    };
  }, [openerRef]);
  return createPortal(
    <dialog
      className="volunteer-mission-panel"
      aria-label="Active mission"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX >= box.right ||
          event.clientY < box.top ||
          event.clientY >= box.bottom
        )
          onClose();
      }}
    >
      <header>
        <h2>Active mission</h2>
        <button
          type="button"
          aria-label="Close active mission"
          onClick={onClose}
        >
          <X size={24} />
        </button>
      </header>
      <div className="volunteer-mission-panel-body">
        {mission ? (
          <>
            <p className="volunteer-mission-reference">{mission.reference}</p>
            <h3 className="volunteer-mission-title">{mission.title}</h3>
            <dl className="volunteer-mission-facts">
              <div>
                <dt>Area</dt>
                <dd>{mission.area}</dd>
              </div>
              <div>
                <dt>People reported</dt>
                <dd>{mission.people}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{missionStatusLabel(mission.status)}</dd>
              </div>
            </dl>
            {!!mission.history.length && (
              <StatusTimeline
                events={mission.history}
                formatTime={formatTime}
              />
            )}
            <Link
              className="volunteer-mission-continue"
              to={`/volunteer/missions?tab=active&case=${encodeURIComponent(mission.reference)}`}
              state={navigationOrigin(location)}
              onClick={() => {
                navigating.current = true;
                onClose();
              }}
            >
              Continue mission
            </Link>
          </>
        ) : (
          <>
            <h3>No active mission</h3>
            <p>Your accepted mission will appear here.</p>
            <Link
              className="volunteer-mission-continue"
              to="/volunteer/missions"
              state={navigationOrigin(location)}
              onClick={() => {
                navigating.current = true;
                onClose();
              }}
            >
              Browse missions
            </Link>
          </>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
