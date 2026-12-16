// Logic and data helpers for selected Forecast Area.
import { resolveHomeArea, type HomeArea } from "./homeAreas";
import { useSyncExternalStore } from "react";

const key = "rescuflow:forecast-area";
const eventName = "rescuflow:forecast-area-changed";
let volatileArea: HomeArea | undefined;
let revision = 0;

// Handles selected Forecast Area for this feature.
export function selectedForecastArea(area: string | null): HomeArea {
  if (area !== null) return resolveHomeArea(area);
  if (volatileArea) return volatileArea;
  try {
    return resolveHomeArea(localStorage.getItem(key));
  } catch {
    return resolveHomeArea(null);
  }
}

// Handles save Forecast Area for this feature.
export function saveForecastArea(area: HomeArea) {
  try {
    localStorage.setItem(key, area);
    volatileArea = undefined;
  } catch {
    volatileArea = area;
  }
  revision++;
  window.dispatchEvent(new Event(eventName));
}

// Handles forecast Area Revision for this feature.
export function forecastAreaRevision() {
  return revision;
}
// Handles subscribe Forecast Area for this feature.
export function subscribeForecastArea(listener: () => void) {
  // Handles storage for this feature.
  const storage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      volatileArea = undefined;
      revision++;
      listener();
    }
  };
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(eventName, listener);
    window.removeEventListener("storage", storage);
  };
}
// Handles use Selected Forecast Area for this feature.
export function useSelectedForecastArea(): HomeArea {
  return useSyncExternalStore(
    subscribeForecastArea,
    () => selectedForecastArea(null),
    () => resolveHomeArea(null),
  );
}
