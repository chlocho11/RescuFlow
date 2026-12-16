import { firebase } from "../firebase-access/firebase.ts";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (state: string, status = 200) => Response.json({ state }, { status, headers });

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return reply("unavailable", 405);
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token || token.length > 8192) return reply("unavailable", 401);
  let uid: string;
  try {
    const identity = await firebase.verify(token);
    const user = await firebase.lookup(identity.uid);
    if (user.localId !== identity.uid || user.disabled || !user.emailVerified ||
      !Number.isFinite(Number(user.validSince || 0)) || identity.authTime < Number(user.validSince || 0)) {
      return reply("unavailable", 403);
    }
    uid = identity.uid;
  } catch { return reply("unavailable", 401); }

  try {
    const reader = request.body?.getReader();
    const bytes = new Uint8Array(300);
    let size = 0;
    if (reader) for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (size + chunk.value.length > bytes.length) {
        await reader.cancel();
        return reply("unavailable", 413);
      }
      bytes.set(chunk.value, size);
      size += chunk.value.length;
    }
    const body = new TextDecoder().decode(bytes.subarray(0, size));
    const { navigationReference, missionReference, reference: previousReference, hasEstimate } = JSON.parse(body);
    const reference = navigationReference ?? missionReference ?? previousReference;
    if (typeof reference !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(reference)) {
      return reply("unavailable", 400);
    }
    const key = Deno.env.get("GOOGLE_RESCUE_ROUTES_KEY");
    if (!key) return reply("unconfigured");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const reservation = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/reserve_rescue_route`, {
      method: "POST",
      headers: { apikey: service!, Authorization: `Bearer ${service}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_reference: reference, p_actor_uid: uid, p_has_estimate: hasEstimate === true }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!reservation.ok) return reply("unavailable", 502);
    const { state, origin, destination, destinationKind } = await reservation.json();
    if (state !== "reserved") return reply(state);
    if (destinationKind !== "submitted_sos") return reply("unconfigured");
    if (![origin, destination].every(point => point && Number.isFinite(point.lat) &&
      Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180)) return reply("unavailable");
    const waypoint = (point: { lat: number; lng: number }) => ({
      location: { latLng: { latitude: point.lat, longitude: point.lng } },
    });
    const result = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.legs.steps.polyline.encodedPolyline,routes.legs.steps.navigationInstruction.instructions",
      },
      body: JSON.stringify({ origin: waypoint(origin), destination: waypoint(destination),
        travelMode: "DRIVE", routingPreference: "TRAFFIC_AWARE", polylineQuality: "HIGH_QUALITY", computeAlternativeRoutes: false }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!result.ok) return reply(result.status === 429 ? "provider_limit" : "unavailable");
    const route = (await result.json()).routes?.[0];
    const seconds = typeof route?.duration === "string" && /^\d+(?:\.\d+)?s$/.test(route.duration)
      ? Number(route.duration.slice(0, -1)) : NaN;
    const metres = route?.distanceMeters, encoded = route?.polyline?.encodedPolyline;
    if (!Number.isFinite(seconds) || !Number.isInteger(metres) || metres < 0 ||
      typeof encoded !== "string" || encoded.length < 2 || encoded.length > 50_000) return reply("unavailable");
    const steps = Array.isArray(route.legs) ? route.legs.flatMap((leg: { steps?: unknown[] }) =>
      Array.isArray(leg.steps) ? leg.steps : [],
    ).map((step: { polyline?: { encodedPolyline?: string }; navigationInstruction?: { instructions?: string } }) => ({
      encoded: step.polyline?.encodedPolyline ?? "", instruction: step.navigationInstruction?.instructions ?? "",
    })) : [];
    return Response.json({ state: "ready", destinationKind, steps, seconds, metres, encoded, calculatedAt: new Date().toISOString() }, { headers });
  } catch { return reply("unavailable", 502); }
});
