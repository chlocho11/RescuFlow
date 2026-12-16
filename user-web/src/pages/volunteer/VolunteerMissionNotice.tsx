// UI component for Volunteer Mission Notice.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { InAppNotice } from "../../components/InAppNotice";
import {
  volunteerHomeSource,
  type VolunteerHomeSnapshot,
} from "./volunteerHomeData";

type Notice = { id: string; title: string; destination: string };

// Handles Volunteer Mission Notice for this feature.
export function VolunteerMissionNotice({ uid }: { uid?: string }) {
  const [notice, setNotice] = useState<Notice>();

  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    let previous: VolunteerHomeSnapshot | undefined;
    let loading = false;

    // Handles refresh for this feature.

    async function refresh() {
      if (loading || controller.signal.aborted || document.hidden) return;
      loading = true;
      try {
        const current = await volunteerHomeSource.load({
          actorUid: uid,
          signal: controller.signal,
        });
        if (controller.signal.aborted || current.status !== "ready") return;
        if (previous?.status === "ready") {
          const previousCases = new Set(
            previous.dashboard?.cases.map((item) => item.reference),
          );
          const newCase = current.dashboard?.cases.find(
            (item) => !previousCases.has(item.reference),
          );
          const active = current.activeMission;
          if (
            active &&
            (active.reference !== previous.activeMission?.reference ||
              active.status !== previous.activeMission.status)
          ) {
            setNotice({
              id: `${active.reference}:${active.status}`,
              title: `${active.title} · ${active.status}`,
              destination: `/volunteer/missions?tab=active&case=${encodeURIComponent(active.reference)}`,
            });
          } else if (newCase) {
            setNotice({
              id: newCase.reference,
              title: `New rescue case · ${newCase.emergency}`,
              destination: `/volunteer/missions?tab=available&case=${encodeURIComponent(newCase.reference)}`,
            });
          }
        }
        previous = current;
      } catch {
        /* Alerts and missions retain their unavailable states. */
      } finally {
        loading = false;
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 15_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [uid]);

  return notice ? (
    <InAppNotice
      key={notice.id}
      label="New Volunteer rescue update"
      closeLabel="Dismiss Volunteer update"
      title={notice.title}
      onDismiss={() => setNotice(undefined)}
    >
      <Link to={notice.destination} onClick={() => setNotice(undefined)}>
        View mission
      </Link>
    </InAppNotice>
  ) : null;
}
