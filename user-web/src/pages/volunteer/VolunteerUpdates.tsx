// UI component for Volunteer Updates.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { readVolunteerApplicationStatus } from "../auth/onboardingService";
import {
  volunteerHomeSource,
  type VolunteerHomeSnapshot,
} from "./volunteerHomeData";

type Snapshot = {
  application: string | null;
  missions?: VolunteerHomeSnapshot;
};
// Handles Volunteer Updates for this feature.
export function VolunteerUpdates({
  uid,
  preview,
}: {
  uid?: string;
  preview?: Snapshot;
}) {
  const [loaded, setResult] = useState<Snapshot>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    // Handles load for this feature.
    async function load() {
      const application = await readVolunteerApplicationStatus(
        uid!,
        controller.signal,
      );
      const missions =
        application === "approved"
          ? await volunteerHomeSource.load({
              actorUid: uid,
              signal: controller.signal,
            })
          : undefined;
      if (!controller.signal.aborted) setResult({ application, missions });
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [uid, revision]);
  // Handles refresh for this feature.
  function refresh() {
    setResult(undefined);
    setFailed(false);
    setRevision((value) => value + 1);
  }
  const result = preview ?? loaded;
  const missions =
    result?.missions?.status === "ready" ? result.missions : undefined;
  const applicationLabel =
    result?.application === "approved"
      ? "Approved"
      : result?.application === "pending"
        ? "Under review"
        : result?.application === "rejected"
          ? "Not approved"
          : undefined;
  return (
    <section className="volunteer-updates" aria-label="Volunteer updates">
      <header>
        <h2>Volunteer updates</h2>
        {uid && (
          <button type="button" disabled={!failed && !result} onClick={refresh}>
            Refresh
          </button>
        )}
      </header>
      {!uid && !preview ? (
        <p>Sign in as a Volunteer to view your updates.</p>
      ) : failed ? (
        <p role="alert">Your Volunteer updates could not be loaded.</p>
      ) : !result ? (
        <p role="status">Checking your updates…</p>
      ) : (
        <>
          {missions && <h3>Rescue updates</h3>}
          {missions?.activeMission && (
            <Link
              to={`/volunteer/missions?${new URLSearchParams({ tab: "active", case: missions.activeMission.reference })}`}
            >
              <strong>{missions.activeMission.title}</strong>
              <span>{missions.activeMission.status} · Continue mission</span>
            </Link>
          )}
          {missions?.dashboard && (
            <Link to="/volunteer/map?view=cases">
              <strong>Available cases</strong>
              <span>{missions.dashboard.waiting} waiting · View cases</span>
            </Link>
          )}
          {result.missions?.status === "unavailable" && (
            <p role="status">
              Mission updates could not be loaded. Refresh to try again.
            </p>
          )}
          {applicationLabel && (
            <Link to="/volunteer/account">
              <strong>Application status</strong>{" "}
              <span>{applicationLabel}</span>
            </Link>
          )}
          {!applicationLabel && (
            <Link to="/volunteer/account">View your application</Link>
          )}
        </>
      )}
    </section>
  );
}
