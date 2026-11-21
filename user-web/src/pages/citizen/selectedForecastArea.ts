import { resolveHomeArea, type HomeArea } from "./homeAreas";
import { useSyncExternalStore } from 'react';

const key = "rescuflow:forecast-area";
const eventName = 'rescuflow:forecast-area-changed';
let volatileArea: HomeArea | undefined;
let revision = 0;

export function selectedForecastArea(area: string | null): HomeArea {
  if (area !== null) return resolveHomeArea(area);
  if (volatileArea) return volatileArea;
  try { return resolveHomeArea(localStorage.getItem(key)); }
  catch { return resolveHomeArea(null); }
}

export function saveForecastArea(area: HomeArea) {
  try { localStorage.setItem(key, area); volatileArea = undefined; } catch { volatileArea = area; }
  revision++;
  window.dispatchEvent(new Event(eventName));
}

export function forecastAreaRevision() { return revision; }
export function subscribeForecastArea(listener: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === key || event.key === null) { volatileArea = undefined; revision++; listener(); } };
  window.addEventListener(eventName, listener); window.addEventListener('storage', storage);
  return () => { window.removeEventListener(eventName, listener); window.removeEventListener('storage', storage); };
}
export function useSelectedForecastArea(): HomeArea {
  return useSyncExternalStore(subscribeForecastArea, () => selectedForecastArea(null), () => resolveHomeArea(null));
}
