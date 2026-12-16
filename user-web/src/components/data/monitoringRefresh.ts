// Logic and data helpers for monitoring Refresh.
import { useSyncExternalStore } from "react";
import {
  refreshPublishedMonitoring,
  sharedMonitoringConfigured,
} from "../../features/monitoring-data/publishedMonitoring";

// Handles monitoring Updated Event for this feature.
export const monitoringUpdatedEvent = "rescuflow:monitoring-updated";
const stateEvent = "rescuflow:monitoring-refresh";
type RefreshState = { busy: boolean; message: string; failed?: boolean };
let state: RefreshState = { busy: false, message: "" };
let pending: Promise<void> | undefined;
// Handles monitoring Refresh Snapshot for this feature.
export const monitoringRefreshSnapshot = () => state;
// Handles publish for this feature.
function publish(next: RefreshState) {
  state = next;
  window.dispatchEvent(new Event(stateEvent));
}
// Handles subscribe for this feature.
function subscribe(listener: () => void) {
  window.addEventListener(stateEvent, listener);
  return () => window.removeEventListener(stateEvent, listener);
}
// Handles use Monitoring Refresh for this feature.
export function useMonitoringRefresh() {
  return useSyncExternalStore(subscribe, monitoringRefreshSnapshot);
}
// Handles monitoring Refresh Available for this feature.
export const monitoringRefreshAvailable = sharedMonitoringConfigured;

// User gestures reload published Supabase data; only Admin captures source data.
// Handles refresh Monitoring for this feature.
export function refreshMonitoring(): Promise<void> {
  if (!monitoringRefreshAvailable())
    return Promise.reject(new Error("Shared data unavailable"));
  if (pending) return pending;
  publish({ busy: true, message: "Refreshing readings…" });
  pending = (async () => {
    // A cached result still gets a readable loading cue; longer requests keep
    // their actual pending state rather than stopping on a timer.
    const feedbackDelay = new Promise<void>((resolve) =>
      window.setTimeout(resolve, 1200),
    );
    try {
      const result = await refreshPublishedMonitoring(
        new AbortController().signal,
      );
      await feedbackDelay;
      publish({
        busy: false,
        message: result.hasPublished
          ? "Published readings loaded."
          : "No published updates yet.",
      });
      window.dispatchEvent(new Event(monitoringUpdatedEvent));
    } catch (error) {
      await feedbackDelay;
      publish({
        busy: false,
        failed: true,
        message: "Couldn’t refresh readings. Previous readings kept.",
      });
      throw error;
    } finally {
      pending = undefined;
    }
  })();
  return pending;
}
