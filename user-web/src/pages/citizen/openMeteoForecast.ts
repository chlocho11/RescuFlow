import type { LocationForecastResponse } from "../../../../supabase/functions/location-forecast/provider";
import type { HomeArea } from "./homeAreas";

export async function loadLocationForecast(area: HomeArea, signal: AbortSignal) {
  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) throw new Error("Forecast service unavailable");
  const url = new URL("/functions/v1/location-forecast", base);
  url.searchParams.set("area", area);
  const response = await fetch(url.toString(), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) throw new Error("Forecast unavailable");
  const forecast = await response.json() as LocationForecastResponse;
  if (forecast.area !== area || typeof forecast.stale !== "boolean" ||
      !Number.isFinite(forecast.fetchedAt) || !Array.isArray(forecast.hours) || !forecast.hours.length ||
      !Array.isArray(forecast.days)) throw new Error("Invalid location forecast");
  return forecast;
}
