import { homeAreas, type HomeArea } from "../_shared/homeAreas.ts";

type Point = { latitude: number; longitude: number };
type Forecast = { gaugeId: string; gaugeLocation: Point; severity: string; issuedTime: string };
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "apikey", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const endpoint = "https://floodforecasting.googleapis.com/v1/floodStatus:searchLatestFloodStatusByArea";
let cache: { expires: number; forecasts: Forecast[] } | undefined;
let pending: Promise<Forecast[]> | undefined;

async function fetchForecasts(key: string): Promise<Forecast[]> {
  const forecasts: Forecast[] = [];
  let pageToken: string | undefined;
  const seenTokens = new Set<string>();
  do {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
      body: JSON.stringify({ regionCode: "MY", includeNonQualityVerified: false, pageToken }),
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error("Google rejected the forecast request");
    const page = await response.json() as { floodStatuses?: Forecast[]; nextPageToken?: string };
    for (const status of page.floodStatuses ?? []) {
      if (typeof status.gaugeId === "string" && typeof status.severity === "string" &&
          Number.isFinite(Date.parse(status.issuedTime)) && Number.isFinite(status.gaugeLocation?.latitude) &&
          Number.isFinite(status.gaugeLocation?.longitude)) forecasts.push(status);
    }
    pageToken = page.nextPageToken;
    if (pageToken && seenTokens.has(pageToken)) throw new Error("Repeated forecast page");
    if (pageToken) seenTokens.add(pageToken);
  } while (pageToken);
  return forecasts;
}

function distanceKm(center: { lat: number; lng: number }, point: Point) {
  const radians = Math.PI / 180;
  const haversine = Math.sin((point.latitude - center.lat) * radians / 2) ** 2 +
    Math.cos(center.lat * radians) * Math.cos(point.latitude * radians) *
    Math.sin((point.longitude - center.lng) * radians / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers });
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
  const area = new URL(request.url).searchParams.get("area");
  if (!area || !Object.hasOwn(homeAreas, area)) return json({ error: "Unknown area" }, 400);
  const key = Deno.env.get("GOOGLE_FLOOD_API_KEY");
  if (!key) return json({ error: "Flood Hub is not configured" }, 503);
  try {
    if (!cache || cache.expires <= Date.now()) {
      pending ??= fetchForecasts(key).then(forecasts => {
        cache = { forecasts, expires: Date.now() + 15 * 60_000 };
        return forecasts;
      }).finally(() => { pending = undefined; });
      await pending;
    }
    const forecasts = cache!.forecasts
      .filter(status => distanceKm(homeAreas[area as HomeArea], status.gaugeLocation) <= 50)
      .map(({ gaugeId, severity, issuedTime }) => ({ gaugeId, severity, issuedTime }));
    return json({ forecasts });
  } catch {
    return json({ error: "Flood Hub forecast request failed" }, 502);
  }
});
