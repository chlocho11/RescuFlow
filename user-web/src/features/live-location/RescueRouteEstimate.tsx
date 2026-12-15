import { useEffect, useState } from "react";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { supabase } from "../../lib/supabase";
import { useRescueRoute } from "./useRescueRoute";
import { validPoint, type RescuePoint } from "../../pages/citizen/sosModel";
import "./RescueTracking.css";

export function pickupMarker(point: RescuePoint | undefined): Parameters<typeof GoogleBasemap>[0]["items"] {
  return validPoint(point) ? [{
    id: "confirmed-pickup", kind: "case", liveMarker: "pickup", sample: false, title: "Confirmed pickup",
    position: point!, summary: "", meta: "", status: "",
  }] : [];
}

export function RescueMapLegend() {
  return <div className="rf-rescue-legend" aria-label="Map legend">
    <span><i className="admin-location-pin is-volunteer" aria-hidden="true">V</i> Volunteer GPS</span>
    <span><i className="admin-location-pin is-citizen" aria-hidden="true">C</i> Citizen GPS</span>
    <span><i className="admin-location-pin is-pickup" aria-hidden="true">P</i> Confirmed pickup</span>
  </div>;
}

export function RouteEstimate({ result }: { result: ReturnType<typeof useRescueRoute> }) {
  const route = result?.route;
  const fresh = result && ["ready", "unchanged"].includes(result.state);
  const arrival = route && new Date(Date.parse(route.calculatedAt) + route.seconds * 1000);
  return <div className="rf-route-estimate" aria-label="Road route estimate">
    <dl className="rf-route-metrics">
      <div><dt>Road ETA</dt><dd>{route ? `${Math.ceil(route.seconds / 60)} min` : "—"}</dd></div>
      <div><dt>Remaining distance</dt><dd>{route ? `${(route.metres / 1000).toFixed(1)} km` : "—"}</dd></div>
    </dl>
    {route ? <>
      {fresh && arrival && <p className="rf-route-arrival">Estimated arrival <time dateTime={arrival.toISOString()}>{arrival.toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur", hour: "numeric", minute: "2-digit" })} MYT</time></p>}
      <small>{fresh ? "Route calculated" : "Last estimate · update unavailable"} · <time dateTime={route.calculatedAt}>{new Date(route.calculatedAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</time></small>
    </> : <p role="status">{!result ? "Checking road route…" : result.state === "waiting_for_volunteer_gps"
      ? "Waiting for a recent Volunteer GPS fix." : result.state === "waiting_for_citizen_gps"
        ? "Waiting for a recent Citizen GPS fix." : result.state === "positions_close"
          ? "Both devices report nearly the same position." : result.state === "unconfigured"
            ? "Live routing requires the updated routing service." : ["daily_limit", "provider_limit"].includes(result.state)
        ? "Route request limit reached." : result.state === "cooldown" ? "Route refresh is temporarily rate-limited." : "Road estimate unavailable."}</p>}
  </div>;
}

export function RescueRouteEstimate({ reference, pickup, enabled = true, volunteer = false }: {
  reference: string; pickup?: RescuePoint; enabled?: boolean; volunteer?: boolean;
}) {
  const result = useRescueRoute(enabled ? reference : undefined);
  const [positions, setPositions] = useState<{ reference: string; items: Parameters<typeof GoogleBasemap>[0]["items"] }>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let busy = false;
    async function read() {
      if (document.hidden || busy || controller.signal.aborted) return;
      window.clearTimeout(timer);
      busy = true;
      try {
        const response = await supabase.rpc("read_rescue_route_positions", { p_reference: reference })
          .abortSignal(AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)]));
        if (response.error || !Array.isArray(response.data)) throw Error("Positions unavailable");
        if (!controller.signal.aborted) setPositions({ reference, items: response.data.filter(fix =>
          (fix.participant === "citizen" || fix.participant === "volunteer")
          && validPoint({ lat: fix.latitude, lng: fix.longitude })
          && Number.isFinite(Date.parse(fix.observed_at)),
        ).map(fix => ({
          id: fix.participant, title: fix.participant === "volunteer" ? "Volunteer" : "Citizen",
          kind: "volunteer", sample: false, liveMarker: fix.participant,
          stale: Date.now() - Date.parse(fix.observed_at) >= 30_000,
          position: { lat: fix.latitude, lng: fix.longitude }, summary: "", meta: "", status: "",
        })) });
      } catch {
        if (!controller.signal.aborted) setPositions(undefined);
      } finally {
        busy = false;
        if (!controller.signal.aborted) timer = window.setTimeout(read, 10_000);
      }
    }
    void read();
    document.addEventListener("visibilitychange", read);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [reference, enabled]);
  const items = [...pickupMarker(pickup), ...(enabled && positions?.reference === reference ? positions.items : [])];
  const citizen = items.find(item => item.liveMarker === "citizen" && !item.stale);
  const freshVolunteer = items.some(item => item.liveMarker === "volunteer" && !item.stale);
  const activeRoute = citizen && freshVolunteer ? result?.route : undefined;
  const directions = volunteer && citizen && activeRoute ? new URLSearchParams({
    api: "1", destination: `${citizen.position.lat},${citizen.position.lng}`, dir_action: "navigate",
  }) : undefined;
  return <section className="rf-live-location rf-rescue-map-card" aria-label="Route to Citizen">
    <h3>Route to Citizen</h3>
    <p>Live Volunteer GPS → live Citizen GPS. The confirmed pickup stays on the map.</p>
    {enabled && <RouteEstimate result={result?.route && !activeRoute ? {
      ...result, state: !freshVolunteer ? "waiting_for_volunteer_gps" : "waiting_for_citizen_gps", route: undefined,
    } : result} />}
    {(activeRoute || items.length > 0) && <div className="volunteer-case-location-map rf-rescue-route-map">
      <GoogleBasemap items={items} center={pickup} zoom={14} zoomControl onSelect={() => {}} route={activeRoute?.encoded}
        routeKey={reference} fitItems={!activeRoute} mapLabel="Road route between live Citizen and Volunteer positions" />
    </div>}
    <RescueMapLegend />
    {directions && <a className="volunteer-case-primary volunteer-case-route"
      href={`https://www.google.com/maps/dir/?${directions}`} target="_blank" rel="noopener noreferrer">
      Navigate to Citizen’s current location
    </a>}
  </section>;
}
