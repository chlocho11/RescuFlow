import { GoogleBasemap } from "../../../user-web/src/components/maps/GoogleBasemap";
import { pickupMarker, RouteEstimate } from "../../../user-web/src/features/live-location/RescueRouteEstimate";
import {
  rescueLocationAge,
  rescueLocationIsStale,
  useLiveRescueLocations,
} from "./liveRescueLocations";
import { useRescueRoute } from "../../../user-web/src/features/live-location/useRescueRoute";
import { validPoint, type RescuePoint } from "../../../user-web/src/pages/citizen/sosModel";
import "./MissionLiveMap.css";

function formatLocationAge(age: number) {
  const minutes = Math.floor(age / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes
    ? `${hours} hr ${remainingMinutes} min ago`
    : `${hours} hr ago`;
}

export function MissionLiveMap({
  reference,
  point,
}: {
  reference: string;
  point?: RescuePoint;
}) {
  const feed = useLiveRescueLocations(true);
  const route = useRescueRoute(reference);
  const fixes =
    feed.locations?.filter((item) => item.reference === reference) ?? [];
  const volunteer = fixes.find(
    (item) =>
      item.participant === "volunteer" &&
      !rescueLocationIsStale(item, feed.now),
  );
  const activeRoute =
    volunteer && ["ready", "unchanged"].includes(route?.state ?? "")
      ? route?.route
      : undefined;
  const markers = fixes.map((fix) => ({
    id: `${fix.participant}:${fix.reference}`,
    kind: "volunteer" as const,
    sample: false,
    title: `${fix.participant} location`,
    position: { lat: fix.latitude, lng: fix.longitude },
    summary: "",
    meta: "",
    status: "",
    liveMarker: fix.participant,
    stale: rescueLocationIsStale(fix, feed.now),
  }));
  const submittedPoint = validPoint(point) ? point : undefined;

  return (
    <section
      className="mission-live-map"
      aria-label="Mission map and route"
    >
      <h2>Mission map</h2>
      <div className="mission-live-map-canvas">
        <GoogleBasemap
          items={[...pickupMarker(submittedPoint), ...markers]}
          center={submittedPoint ?? { lat: 3.12, lng: 101.55 }}
          zoom={submittedPoint ? 15 : 9}
          fitItems={!activeRoute}
          route={activeRoute?.encoded}
          routeKey={reference}
          mapLabel="Submitted SOS location and shared mission positions"
          onSelect={() => {}}
          zoomControl
        />
      </div>
      <div className="mission-live-map-legend">
        P: Submitted SOS location · V: Volunteer GPS · C: Citizen GPS
      </div>
      {feed.error && (
        <p className="mission-live-map-feed-status" role="status">
          Location feed unavailable. Any saved positions are shown only until
          they expire.
        </p>
      )}
      {!feed.locations && !feed.error && (
        <p className="mission-live-map-feed-status" role="status">
          Loading shared locations…
        </p>
      )}
      <div
        className="mission-live-map-locations"
        aria-label="Citizen and Volunteer locations"
      >
        {(["citizen", "volunteer"] as const).map((participant) => {
          const label = participant === "citizen" ? "Citizen" : "Volunteer";
          const fix = fixes.find((item) => item.participant === participant);
          if (!fix) {
            const state = feed.error
              ? "unavailable"
              : feed.locations
                ? "waiting"
                : "checking";
            return (
              <article
                key={participant}
                data-participant={participant}
                data-state={state}
              >
                <header>
                  <strong>{label} location</strong>
                  <span className="mission-location-status" data-state={state}>
                    {state === "unavailable"
                      ? "Unavailable"
                      : state === "checking"
                        ? "Checking"
                        : "Waiting"}
                  </span>
                </header>
                <span>
                  {state === "unavailable"
                    ? "Location feed unavailable"
                    : state === "checking"
                      ? "Checking for GPS"
                      : "Waiting for GPS"}
                </span>
              </article>
            );
          }
          const age = rescueLocationAge(fix, feed.now);
          const stale = rescueLocationIsStale(fix, feed.now);
          const state = stale ? "stale" : feed.error ? "recent" : "live";
          return (
            <article
              key={participant}
              data-participant={participant}
              data-state={state}
            >
              <header>
                <strong>{label} location</strong>
                <span className="mission-location-status" data-state={state}>
                  {state === "live"
                    ? "Live"
                    : state === "recent"
                      ? "Recent"
                      : "Stale"}
                </span>
              </header>
              <span>
                {fix.latitude.toFixed(5)}, {fix.longitude.toFixed(5)}
                {Number.isFinite(fix.accuracy)
                  ? ` · accuracy ±${Math.round(fix.accuracy)} m`
                  : ""}
              </span>
              <span>{formatLocationAge(age)}</span>
              <time dateTime={fix.observed_at}>
                {new Date(fix.observed_at).toLocaleString("en-MY", {
                  timeZone: "Asia/Kuala_Lumpur",
                })}{" "}
                MYT
              </time>
            </article>
          );
        })}
      </div>
      <RouteEstimate
        result={
          volunteer
            ? route
            : { reference, state: "waiting_for_volunteer_gps" }
        }
      />
    </section>
  );
}
