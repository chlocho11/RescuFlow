// Logic and data helpers for weather Preference Sync State.
import { useSyncExternalStore } from "react";
import type { HomeArea } from "../pages/citizen/homeAreas";

export type WeatherSyncState = {
  uid: string;
  area: HomeArea;
  status: "saving" | "saved" | "failed" | "disabled";
  confirmedArea?: HomeArea;
};
let state: WeatherSyncState | undefined;
const listeners = new Set<() => void>();
// Handles subscribe for this feature.
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
// Handles snapshot for this feature.
const snapshot = () => state;
// Handles publish Weather Sync State for this feature.
export function publishWeatherSyncState(next?: WeatherSyncState) {
  state = next;
  listeners.forEach((listener) => listener());
}
/** Status is deliberately memory-only and cannot cross account/town boundaries. */
// Handles use Weather Sync State for this feature.
export function useWeatherSyncState(
  uid: string | undefined,
  area: HomeArea,
): WeatherSyncState | undefined {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  return uid && current?.uid === uid && current.area === area
    ? current
    : undefined;
}
// Handles retry Weather Preference Sync for this feature.
export function retryWeatherPreferenceSync() {
  window.dispatchEvent(new Event("rescuflow:weather-preference-retry"));
}
