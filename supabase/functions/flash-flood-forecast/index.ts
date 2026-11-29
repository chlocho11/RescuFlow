const api = "https://floodforecasting.googleapis.com/v1";
const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
type FlashFloodEvent = {
  forecastIssueTime: string;
  forecastPeriodHours: number;
  likelyAffectedPolygonId?: string;
  highlyLikelyAffectedPolygonId?: string;
};
type Zone = { id: string; likelihood: string; expiresAt: string; kml: string };
let cache: { zones: Zone[]; until: number } | undefined;
let pending: Promise<Zone[]> | undefined;

async function load(key: string) {
  const requestLimit = AbortSignal.timeout(12000);
  const googleHeaders = { "x-goog-api-key": key, "Content-Type": "application/json" };
  const zones: Zone[] = [];
  const seen = new Set<string>();
  let pageToken: string | undefined;
  let pages = 0;
  do {
    if (++pages > 5) throw new Error("Too many flash flood pages");
    const response = await fetch(`${api}/flashFloods:search`, {
      method: "POST", headers: googleHeaders, signal: requestLimit,
      body: JSON.stringify({ countryCodes: ["MY"], pageSize: 100, pageToken }),
    });
    if (!response.ok) throw new Error("Flash flood search failed");
    const page = await response.json() as { flashFloodEvents?: FlashFloodEvent[]; nextPageToken?: string };
    for (const event of page.flashFloodEvents ?? []) {
      const expiry = Date.parse(event.forecastIssueTime) + event.forecastPeriodHours * 3600000;
      if (!Number.isFinite(expiry) || expiry <= Date.now()) continue;
      for (const [likelihood, id] of [["Likely", event.likelyAffectedPolygonId], ["Highly likely", event.highlyLikelyAffectedPolygonId]]) {
        if (!id || seen.has(id)) continue;
        if (seen.size >= 100) throw new Error("Too many flash flood polygons");
        seen.add(id);
        const polygon = await fetch(`${api}/serializedPolygons/${encodeURIComponent(id)}`, {
          headers: googleHeaders, signal: requestLimit,
        });
        if (!polygon.ok) throw new Error("Flash flood polygon request failed");
        const data = await polygon.json() as { kml?: string };
        if (!data.kml || data.kml.length > 500000) throw new Error("Invalid flash flood polygon");
        zones.push({ id, likelihood, expiresAt: new Date(expiry).toISOString(), kml: data.kml });
      }
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  cache = { zones, until: Date.now() + 5 * 60000 };
  return zones;
}

Deno.serve(async request => {
  if (request.method !== "GET") return new Response(null, { status: 405, headers });
  const key = Deno.env.get("GOOGLE_FLOOD_FORECASTING_API_KEY");
  if (!key) return Response.json({ error: "Flash flood forecast unavailable" }, { status: 503, headers });
  try {
    const zones = cache && cache.until > Date.now()
      ? cache.zones
      : await (pending ??= load(key).finally(() => { pending = undefined; }));
    return Response.json(zones.filter(zone => Date.parse(zone.expiresAt) > Date.now()), { headers });
  } catch {
    return Response.json({ error: "Flash flood forecast unavailable" }, { status: 502, headers });
  }
});
