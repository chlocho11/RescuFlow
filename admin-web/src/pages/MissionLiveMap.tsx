import { GoogleBasemap } from "../../../user-web/src/components/maps/GoogleBasemap";
import { pickupMarker, RouteEstimate } from "../../../user-web/src/features/live-location/RescueRouteEstimate";
import { useRescueRoute } from "../../../user-web/src/features/live-location/useRescueRoute";
import type { RescuePoint } from "../../../user-web/src/pages/citizen/sosModel";
import { rescueLocationIsStale, useLiveRescueLocations } from "./liveRescueLocations";
import "./MissionLiveMap.css";

export function MissionLiveMap({ reference, point }: { reference: string; point?: RescuePoint }) {
  const feed = useLiveRescueLocations(true);
  const route = useRescueRoute(reference);
  const fixes = feed.locations?.filter((item) => item.reference === reference) ?? [];
  const volunteer = fixes.find((item) => item.participant === "volunteer" && !rescueLocationIsStale(item, feed.now));
  const activeRoute = volunteer && ["ready", "unchanged"].includes(route?.state ?? "") ? route?.route : undefined;
  const markers = fixes.map((fix) => ({ id: `${fix.participant}:${fix.reference}`, kind: "volunteer" as const, sample: false, title: `${fix.participant} location`, position: { lat: fix.latitude, lng: fix.longitude }, summary: "", meta: "", status: "", liveMarker: fix.participant, stale: rescueLocationIsStale(fix, feed.now) }));
  return <section className="mission-live-map" aria-label="Mission map and route"><h2>Mission map</h2>
    <div className="mission-live-map-canvas"><GoogleBasemap items={[...pickupMarker(point), ...markers]} center={point ?? { lat: 3.12, lng: 101.55 }} zoom={point ? 15 : 9} fitItems={!activeRoute} route={activeRoute?.encoded} routeKey={reference} mapLabel="Submitted SOS location and shared mission positions" onSelect={() => {}} zoomControl /></div>
    <div className="mission-live-map-legend">P: Submitted SOS location · V: Volunteer · C: Citizen</div>
    {feed.error ? <p role="status">Shared locations unavailable. Reconnecting when possible.</p> : !feed.locations ? <p role="status">Loading shared locations…</p> : fixes.length === 0 ? <p>No recent locations shared.</p> : fixes.map((fix) => <p key={fix.participant}>{fix.participant === "volunteer" ? "Volunteer" : "Citizen"} location: {rescueLocationIsStale(fix, feed.now) ? "older position" : "recent position"} · <time dateTime={fix.observed_at}>{new Date(fix.observed_at).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</time></p>)}
    <RouteEstimate result={volunteer ? route : { reference, state: "waiting_for_volunteer_gps" }} />
  </section>;
}
