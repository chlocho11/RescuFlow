import { homeAreas, type HomeArea } from "../_shared/homeAreas.ts";
import { fetchLocationForecast, type LocationForecastResponse, type StoredForecast } from "./provider.ts";
import { rainForecastFreshMs, updateRainAdvisories, type RainAdvisory } from "./rainAdvisories.ts";

import { forecastFailure, logForecastFailure } from "./diagnostics.mjs";

type CachedForecast = StoredForecast & { rainAdvisories?: RainAdvisory[] };

const scheduledAreas = ["Petaling Jaya", "Subang Jaya", "Klang", "Kuala Lumpur"] satisfies HomeArea[];
const malaysiaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kuala_Lumpur" });
const freshMs = rainForecastFreshMs;
const publicHeaders = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };

async function database<T>(route: string, init: RequestInit = {}): Promise<T> {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/${route}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw forecastFailure("database_http", response.status);
  return await response.json() as T;
}

function areaQuery(area: HomeArea) {
  return new URLSearchParams({ area_name: `eq.${area}` });
}

async function readCache(area: HomeArea) {
  const query = areaQuery(area);
  query.set("select", "forecast:forecast_data,refresh_token:refresh_lease_token");
  const [row] = await database<{ forecast: CachedForecast | null; refresh_token: string | null }[]>(`location_forecast_cache?${query}`);
  return row;
}

async function refreshForecastData(area: HomeArea) {
  const token = await database<string | null>("rpc/claim_location_forecast_refresh", {
    method: "POST", body: JSON.stringify({ location_name: area }),
  });
  if (!token) return null;
  const query = areaQuery(area);
  query.set("refresh_lease_token", `eq.${token}`);
  query.set("select", "area:area_name");
  const complete = (forecast?: CachedForecast) => database<{ area: HomeArea }[]>(`location_forecast_cache?${query}`, {
    method: "PATCH", headers: { Prefer: "return=representation" },
    body: JSON.stringify({ refresh_lease_token: null, ...(forecast && { forecast_data: forecast }) }),
  });
  try {
    const previous = (await readCache(area))?.forecast?.rainAdvisories ?? [];
    const forecast = await fetchLocationForecast(area);
    const rainAdvisories = updateRainAdvisories(forecast, previous, Date.now());
    if ((await complete({ ...forecast, rainAdvisories })).length !== 1) throw new Error("Forecast refresh lease expired");
    return forecast;
  } catch (error) {
    // Keep the quarter-hour cooldown and last successful forecast after a failure.
    await complete().catch(() => {});
    throw error;
  }
}

async function refreshForecast(area: HomeArea) {
  try { return await refreshForecastData(area); }
  catch (error) { logForecastFailure(area, error); throw error; }
}

function availableForecast(forecast: StoredForecast | null, now = Date.now()): LocationForecastResponse | null {
  if (!forecast) return null;
  const hours = forecast.hours.filter(hour => Date.parse(hour.at) > now).slice(0, 24);
  const days = forecast.days.filter(day => day.date >= malaysiaDate.format(now));
  if (!hours.length || !days.length) return null;
  return { area: forecast.area, current: forecast.current ?? null, fetchedAt: forecast.fetchedAt, hours, days, stale: now - forecast.fetchedAt >= freshMs || hours.length < 24 || days.length < 7 };
}

async function getForecast(area: HomeArea) {
  const cached = availableForecast((await readCache(area))?.forecast ?? null);
  if (cached && !cached.stale) return cached;
  try {
    const updated = await refreshForecast(area);
    if (updated) return availableForecast(updated) ?? cached;
    if (cached) return cached;
    // Another request can be populating a new location. Wait briefly for its write.
    const deadline = Date.now() + 8500;
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 600));
      const row = await readCache(area);
      const available = availableForecast(row?.forecast ?? null);
      if (available) return available;
      if (!row?.refresh_token) break;
    }
  } catch {
    return cached;
  }
  return null;
}

Deno.serve(async (request) => {
  if (request.method === "POST") {
    const secret = Deno.env.get("WEATHER_REFRESH_SECRET");
    if (!secret || request.headers.get("Authorization") !== `Bearer ${secret}`) {
      return new Response(null, { status: 401 });
    }
    const results = await Promise.allSettled(scheduledAreas.map(refreshForecast));
    const failed = scheduledAreas.filter((_, index) => results[index].status === "rejected");
    return failed.length
      ? Response.json({ failed }, { status: 502 })
      : new Response(null, { status: 204 });
  }
  if (request.method !== "GET") return new Response(null, { status: 405, headers: publicHeaders });

  const area = new URL(request.url).searchParams.get("area");
  if (!area || !Object.hasOwn(homeAreas, area)) {
    return Response.json({ error: "Unknown forecast location" }, { status: 400, headers: publicHeaders });
  }
  try {
    if (new URL(request.url).searchParams.get("view") === "rain-advisories") {
      const cached = (await readCache(area as HomeArea))?.forecast;
      const now = Date.now();
      const advisories = cached && now - cached.fetchedAt < freshMs
        ? cached.rainAdvisories?.filter(item => item.active && item.end > now) ?? []
        : [];
      return Response.json({ advisories }, { headers: publicHeaders });
    }
    const forecast = await getForecast(area as HomeArea);
    if (forecast) return Response.json(forecast, { headers: publicHeaders });
  } catch {
    // The response below covers missing data or a temporarily unavailable cache.
  }
  return Response.json({ error: "Forecast unavailable" }, { status: 503, headers: publicHeaders });
});
