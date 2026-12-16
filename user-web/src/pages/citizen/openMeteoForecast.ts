// Logic and data helpers for open Meteo Forecast.
import type { LocationForecastResponse } from "../../../../supabase/functions/location-forecast/provider";
import { currentFields } from "../../../../supabase/functions/location-forecast/provider";
import { homeAreas, type HomeArea } from "./homeAreas";

// Handles load Location Forecast for this feature.
export async function loadLocationForecast(
  area: HomeArea,
  signal: AbortSignal,
) {
  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) throw new Error("Forecast service unavailable");
  const url = new URL("/functions/v1/location-forecast", base);
  url.searchParams.set("area", area);
  const response = await fetch(url.toString(), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) throw new Error("Forecast unavailable");
  // Handles forecast for this feature.
  const forecast = (await response.json()) as LocationForecastResponse;
  if (
    forecast.area !== area ||
    typeof forecast.stale !== "boolean" ||
    !Number.isFinite(forecast.fetchedAt) ||
    !Array.isArray(forecast.hours) ||
    !forecast.hours.length ||
    !Array.isArray(forecast.days)
  )
    throw new Error("Invalid location forecast");
  // Local Home can preview the new field while the hosted function still serves the older contract.
  if (import.meta.env.DEV && !("current" in forecast)) {
    const { lat, lng } = homeAreas[area];
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      timezone: "Asia/Kuala_Lumpur",
      current: currentFields,
    });
    try {
      const live = await fetch(
        "https://api.open-meteo.com/v1/forecast?" + params,
        {
          signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
        },
      );
      if (live.ok) {
        const response = await live.json();
        if (response.utc_offset_seconds === 28800)
          forecast.current = response.current;
      }
    } catch {
      /* Missing current conditions leave the measured readings and forecast available. */
    }
  }
  return forecast;
}
