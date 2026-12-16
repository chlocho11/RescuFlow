// Logic and data helpers for use Published Monitoring Updates.
import { useEffect } from "react";
import {
  publishedMonitoringUpdatedEvent,
  readMonitoringVersions,
  readPublishedMonitoring,
  type MonitoringKind,
} from "./publishedMonitoring";
// Handles use Published Monitoring Updates for this feature.
export function usePublishedMonitoringUpdates() {
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    const previous = new Map<MonitoringKind, number>();
    // Handles check for this feature.
    async function check() {
      if (pending || controller.signal.aborted || document.hidden) return;
      pending = true;
      try {
        const versions = await readMonitoringVersions(controller.signal);
        if (controller.signal.aborted) return;
        const changed = versions.filter(
          (row) => previous.get(row.kind) !== row.revision,
        );
        const results = await Promise.allSettled(
          changed.map(async (row) => {
            const snapshot = await readPublishedMonitoring(
              row.kind,
              controller.signal,
              true,
            );
            if (!snapshot || snapshot.revision < row.revision)
              throw Error("Published revision not ready.");
            return snapshot;
          }),
        );
        if (controller.signal.aborted) return;
        let updated = false;
        for (const result of results)
          if (result.status === "fulfilled") {
            previous.set(result.value.kind, result.value.revision);
            updated = true;
          }
        if (updated)
          window.dispatchEvent(new Event(publishedMonitoringUpdatedEvent));
      } catch {
        /* Last confirmed observations and their original timestamps stay visible. */
      } finally {
        pending = false;
      }
    }
    // Handles resume for this feature.
    const resume = () => {
      void check();
    };
    void check();
    const timer = window.setInterval(resume, 30000);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
}
