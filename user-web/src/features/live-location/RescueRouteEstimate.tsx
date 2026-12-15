import { useEffect, useState } from "react";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { supabase } from "../../lib/supabase";
import { useRescueRoute } from "./useRescueRoute";

export function RouteEstimate({ result }: { result: ReturnType<typeof useRescueRoute> }) {
  const route = result?.route;
  return <div aria-label="Road route estimate">
    {route ? <>
      <p><strong>{Math.ceil(route.seconds / 60)} min ETA</strong> · {(route.metres / 1000).toFixed(1)} km remaining</p>
      <small>{["ready", "unchanged"].includes(result.state) ? "Estimated road route" : "Last estimate · update unavailable"} · <time dateTime={route.calculatedAt}>{new Date(route.calculatedAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</time></small>
    </> : <p role="status">{!result ? "Checking road route…" : result.state === "waiting_for_gps"
      ? "Waiting for a recent, accurate Volunteer GPS fix." : ["daily_limit", "provider_limit"].includes(result.state)
        ? "Route request limit reached." : "Road estimate unavailable."}</p>}
  </div>;
}

export function RescueRouteEstimate({ reference }: { reference: string }) {
  const result = useRescueRoute(reference);
  const [positions, setPositions] = useState<{ reference: string; items: Parameters<typeof GoogleBasemap>[0]["items"] }>();
  useEffect(() => {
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
        if (!controller.signal.aborted) setPositions({ reference, items: response.data.map(fix => ({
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
  }, [reference]);
  const items = positions?.reference === reference ? positions.items : [];
  return <section className="rf-live-location" aria-label="Route to pickup">
    <h3>Route to pickup</h3>
    <RouteEstimate result={result} />
    {(result?.route || items.length > 0) && <div className="volunteer-case-location-map">
      <GoogleBasemap items={items} zoom={12} onSelect={() => {}} route={result?.route?.encoded}
        routeKey={reference} fitItems={!result?.route} mapLabel="Route to pickup and shared positions" />
    </div>}
  </section>;
}
