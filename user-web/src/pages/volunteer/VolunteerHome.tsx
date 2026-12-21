// UI component for Volunteer Home.
import { missionStatusLabel } from "../../components/missionStatusLabel";
import { ArrowRight, ChevronRight, CircleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSession } from "../../app/context";
import { Link, useLocation } from "react-router";
import { FloodHome } from "../common/FloodHome";
import { FavouritePlacesButton } from "../../components/navigation/FavouritePlacesButton";
import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import { QuickAccess } from "../../components/navigation/QuickAccess";
import type { HomeDataSource } from "../citizen/homeData";
import { VolunteerMissionPanel } from "./VolunteerMissionPanel";
import { volunteerHomeSource } from "./volunteerHomeData";
import type {
  VolunteerHomeSnapshot,
  VolunteerHomeSource,
} from "./volunteerHomeData";
import "./VolunteerHome.css";
import { useSelectedForecastArea } from "../citizen/selectedForecastArea";
import { mapDestination, navigationOrigin } from "../../app/navigation";

// Handles Volunteer Home for this feature.
export function VolunteerHome({
  dataSource = volunteerHomeSource,
  awarenessSource,
  preview = false,
}: {
  dataSource?: VolunteerHomeSource;
  awarenessSource?: HomeDataSource;
  preview?: boolean;
}) {
  const { session } = useSession();
  const actorUid = preview ? undefined : session?.uid;
  return (
    <VolunteerHomeContent
      key={actorUid || "guest"}
      actorUid={actorUid}
      dataSource={dataSource}
      awarenessSource={awarenessSource}
    />
  );
}
// Handles Volunteer Home Content for this feature.
function VolunteerHomeContent({
  actorUid,
  dataSource,
  awarenessSource,
}: {
  actorUid?: string;
  dataSource: VolunteerHomeSource;
  awarenessSource?: HomeDataSource;
}) {
  const area = useSelectedForecastArea();
  const location = useLocation();
  const [loaded, setLoaded] = useState<{
    source: VolunteerHomeSource;
    value: VolunteerHomeSnapshot;
  } | null>(null);
  const snapshot = loaded?.source === dataSource ? loaded.value : null;
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [panel, setPanel] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    void dataSource
      .load({ actorUid, signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) {
          setLoaded({ source: dataSource, value: result });
          setError("");
          setBusy(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded({ source: dataSource, value: { status: "unavailable" } });
          setBusy(false);
        }
      });
    return () => controller.abort();
  }, [actorUid, dataSource]);
  const ready = snapshot?.status === "ready" ? snapshot : null;
  // Handles change Availability for this feature.
  async function changeAvailability() {
    const controller = lifetime.current;
    if (
      !ready ||
      ready.available === null ||
      busy ||
      !controller ||
      controller.signal.aborted
    )
      return;
    setBusy(true);
    setError("");
    try {
      const saved = await dataSource.setAvailability(!ready.available, {
        actorUid,
        signal: controller.signal,
      });
      if (typeof saved?.available !== "boolean")
        throw new Error(
          "Availability could not be confirmed. Please try again.",
        );
      if (!controller.signal.aborted)
        setLoaded({
          source: dataSource,
          value: { ...ready, available: saved.available },
        });
    } catch (issue) {
      if (!controller.signal.aborted)
        setError(
          issue instanceof Error
            ? issue.message
            : "Availability could not be saved. Please try again.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  const availability = ready?.available !== null && (
    <section
      className="volunteer-availability"
      aria-label="Mission availability"
    >
      <div className="volunteer-availability-row">
        <span id="volunteer-availability-label">Available for missions</span>
        <small aria-live="polite">
          {busy
            ? "Saving…"
            : ready
              ? ready.available
                ? "On"
                : "Off"
              : "Unavailable"}
        </small>
        <button
          type="button"
          className="volunteer-availability-switch"
          role="switch"
          aria-labelledby="volunteer-availability-label"
          aria-checked={ready?.available || false}
          disabled={!ready || busy}
          aria-busy={busy}
          onClick={() => {
            void changeAvailability();
          }}
        >
          <span />
        </button>
      </div>
      {!snapshot && <p role="status">Loading mission information…</p>}
      {snapshot?.status === "unavailable" && (
        <p role="status">Mission information unavailable.</p>
      )}
      {error && (
        <p className="volunteer-availability-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
  const summary = ready?.dashboard;
  // Handles dashboard for this feature.
  const dashboard = (
    <section className="volunteer-dashboard" aria-label="Volunteer dashboard">
      <h2 className="ios-visually-hidden">Volunteer Home</h2>
      {ready?.activeMission && (
        <button
          type="button"
          className="volunteer-dashboard-active"
          aria-haspopup="dialog"
          aria-expanded={panel}
          onClick={(event) => {
            opener.current = event.currentTarget;
            setPanel(true);
          }}
        >
          Continue active mission ·{" "}
          {missionStatusLabel(ready.activeMission.status)}
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
      <div className="volunteer-dashboard-summary">
        <dl className="volunteer-dashboard-counts">
          <div>
            <dt>
              <Link
                state={navigationOrigin(location)}
                to="/volunteer/missions?tab=available"
              >
                Waiting
              </Link>
            </dt>
            <dd>{summary?.waiting ?? "—"}</dd>
          </div>
          <div>
            <dt>
              <Link
                state={navigationOrigin(location)}
                to="/volunteer/missions?tab=active"
              >
                Ongoing
              </Link>
            </dt>
            <dd>{summary?.ongoing ?? "—"}</dd>
          </div>
          <div>
            <dt>
              <Link
                state={navigationOrigin(location)}
                to="/volunteer/missions?tab=completed"
              >
                Completed
              </Link>
            </dt>
            <dd>{summary?.completed ?? "—"}</dd>
          </div>
        </dl>
        <Link
          state={navigationOrigin(location)}
          className="volunteer-dashboard-map"
          to={`/volunteer${mapDestination(area)}`}
        >
          <QuickAccessIcon name="map" /> View live map{" "}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <section>
        <div className="volunteer-dashboard-heading">
          <h2>Available Cases</h2>
          <Link state={navigationOrigin(location)} to="/volunteer/missions">
            View All Cases <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="volunteer-dashboard-cases">
          {summary?.cases.length ? (
            summary.cases.map((item) => (
              <Link
                state={navigationOrigin(location)}
                key={item.reference}
                to={`/volunteer/missions?tab=available&case=${encodeURIComponent(item.reference)}`}
              >
                <CircleAlert size={18} aria-hidden="true" />
                <span>
                  <strong>{item.emergency}</strong>
                  <small>
                    {item.people} {item.people === 1 ? "person" : "people"}{" "}
                    reported
                  </small>
                </span>
              </Link>
            ))
          ) : (
            <p>
              {!snapshot
                ? "Loading cases…"
                : !summary
                  ? "Case information unavailable."
                  : "No approved cases are waiting."}
            </p>
          )}
        </div>
      </section>
      <QuickAccess
        volunteer
        scope={`volunteer:${actorUid ? `account:${actorUid}` : "guest"}`}
        actions={[
          {
            id: "preparedness",
            label: "Safety Guide",
            content: (
              <Link
                state={navigationOrigin(location)}
                to="/volunteer/preparedness"
              >
                <span
                  className="volunteer-dashboard-action-icon"
                  aria-hidden="true"
                >
                  <QuickAccessIcon name="preparedness" />
                </span>
                <span>Safety Guide</span>
              </Link>
            ),
          },
          {
            id: "missions",
            label: "My Missions",
            content: (
              <Link
                state={navigationOrigin(location)}
                to="/volunteer/missions?tab=active"
              >
                <span
                  className="volunteer-dashboard-action-icon"
                  aria-hidden="true"
                >
                  <QuickAccessIcon name="checklist" />
                </span>
                <span>My Missions</span>
              </Link>
            ),
          },
          {
            id: "favourite",
            label: "Favourite places",
            content: <FavouritePlacesButton volunteer />,
          },
        ]}
      />
      {availability}
    </section>
  );
  return (
    <>
      <FloodHome
        variant="volunteer"
        dataSource={awarenessSource}
        beforeForecast={dashboard}
        showLocationForecast
      />
      {panel && ready && (
        <VolunteerMissionPanel
          mission={ready.activeMission}
          openerRef={opener}
          onClose={() => setPanel(false)}
        />
      )}
    </>
  );
}
