import { resolveHomeArea, type HomeArea } from "./homeAreas";

const key = "rescuflow:forecast-area";

export function selectedForecastArea(area: string | null): HomeArea {
  if (area !== null) return resolveHomeArea(area);
  try { return resolveHomeArea(localStorage.getItem(key)); }
  catch { return resolveHomeArea(null); }
}

export function saveForecastArea(area: HomeArea) {
  try { localStorage.setItem(key, area); } catch { /* The current URL still holds the selection. */ }
}
