// Logic and data helpers for pps Data.
import { loadMonitoringPayload } from "../monitoring-data/publishedMonitoring";
import { recommendPps, type PpsPoint, type PpsResult } from "./ppsRanking.mjs";
import { localSnapshotRefreshAvailable } from "../../components/data/localRefreshAvailability";

// Handles pps Updated Event for this feature.
export const ppsUpdatedEvent = "rescuflow:pps-updated";
export interface PpsSource {
  load(point: PpsPoint, signal: AbortSignal): Promise<PpsResult>;
  refresh(): Promise<void>;
}
let pending: Promise<void> | undefined;
// Handles pps Source for this feature.
export const ppsSource: PpsSource = {
  async load(point, signal) {
    try {
      if (!import.meta.env.DEV)
        throw Error("Local shelter service unavailable");
      const response = await fetch(
        `${import.meta.env.BASE_URL}api/pps/recommend`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ point }),
          signal: AbortSignal.any([signal, AbortSignal.timeout(38000)]),
        },
      );
      if (!response.ok) throw Error("Shelter suggestions unavailable");
      const result = await response.json();
      if (
        !Array.isArray(result?.options) ||
        !["rules", "ai"].includes(result.mode)
      )
        throw Error("Invalid shelter suggestions");
      return result;
    } catch (error) {
      if (signal.aborted) throw error;
      // Static builds keep factual local ranking when a hosted API is absent.
      return recommendPps(
        await loadMonitoringPayload(
          "pps",
          `${import.meta.env.BASE_URL}data/jkm-shelters.json`,
          signal,
        ),
        point,
      );
    }
  },
  refresh() {
    if (!localSnapshotRefreshAvailable())
      return Promise.reject(new Error("Refresh unavailable"));
    if (pending) return pending;
    pending = (async () => {
      const response = await fetch(
        `${import.meta.env.BASE_URL}api/pps/refresh`,
        { method: "POST", signal: AbortSignal.timeout(65000) },
      );
      if (!response.ok || (await response.json()).ok !== true)
        throw Error("Shelter refresh failed");
      window.dispatchEvent(new Event(ppsUpdatedEvent));
    })().finally(() => {
      pending = undefined;
    });
    return pending;
  },
};

// Handles current Pps Location for this feature.
export function currentPpsLocation(): Promise<PpsPoint> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(Error("Location is unavailable. Showing your selected town."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        const now = Date.now();
        if (
          ![
            coords.latitude,
            coords.longitude,
            coords.accuracy,
            timestamp,
          ].every(Number.isFinite) ||
          coords.accuracy <= 0 ||
          coords.accuracy > 2000 ||
          now - timestamp > 120000 ||
          timestamp > now + 5000 ||
          coords.latitude < 2 ||
          coords.latitude > 4.2 ||
          coords.longitude < 100 ||
          coords.longitude > 103
        ) {
          reject(
            Error(
              "Location could not be confirmed. Showing your selected town.",
            ),
          );
          return;
        }
        resolve({ lat: coords.latitude, lng: coords.longitude });
      },
      () =>
        reject(Error("Location is unavailable. Showing your selected town.")),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  });
}
