// UI component for Rescue Route Estimate.
import { useEffect, useMemo, useRef, useState } from "react";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { supabase } from "../../lib/supabase";
import { rescueLocationIsStale } from "./locationFreshness";
import { useRescueRoute } from "./useRescueRoute";
import { validPoint, type RescuePoint } from "../../pages/citizen/sosModel";
import { findRouteGuidance, prepareRouteSteps } from "./routeGuidance";
import "./RescueTracking.css";

// Handles pickup Marker for this feature.
export function pickupMarker(
  point: RescuePoint | undefined,
): Parameters<typeof GoogleBasemap>[0]["items"] {
  return validPoint(point)
    ? [
        {
          id: "confirmed-pickup",
          kind: "case",
          liveMarker: "pickup",
          sample: false,
          title: "Submitted SOS location",
          position: point!,
          summary: "",
          meta: "",
          status: "",
        },
      ]
    : [];
}

// Handles Rescue Map Legend for this feature.
export function RescueMapLegend() {
  return (
    <div className="rf-rescue-legend" aria-label="Map legend">
      <span>
        <i className="admin-location-pin is-volunteer" aria-hidden="true">
          V
        </i>{" "}
        Volunteer GPS
      </span>
      <span>
        <i className="admin-location-pin is-citizen" aria-hidden="true">
          C
        </i>{" "}
        Citizen GPS
      </span>
      <span>
        <i className="admin-location-pin is-pickup" aria-hidden="true">
          P
        </i>{" "}
        Submitted SOS location
      </span>
    </div>
  );
}

// Handles Route Estimate for this feature.
export function RouteEstimate({
  result,
}: {
  result: ReturnType<typeof useRescueRoute>;
}) {
  const route = result?.route;
  const fresh = result && ["ready", "unchanged"].includes(result.state);
  const arrival =
    route && new Date(Date.parse(route.calculatedAt) + route.seconds * 1000);
  return (
    <div className="rf-route-estimate" aria-label="Road route estimate">
      <dl className="rf-route-metrics">
        <div>
          <dt>Road ETA</dt>
          <dd>{route ? `${Math.ceil(route.seconds / 60)} min` : "—"}</dd>
        </div>
        <div>
          <dt>Remaining distance</dt>
          <dd>{route ? `${(route.metres / 1000).toFixed(1)} km` : "—"}</dd>
        </div>
      </dl>
      {route ? (
        <>
          {fresh && arrival && (
            <p className="rf-route-arrival">
              Estimated arrival{" "}
              <time dateTime={arrival.toISOString()}>
                {arrival.toLocaleTimeString("en-MY", {
                  timeZone: "Asia/Kuala_Lumpur",
                  hour: "numeric",
                  minute: "2-digit",
                })}{" "}
                MYT
              </time>
            </p>
          )}
          <small>
            {fresh ? "Route calculated" : "Last estimate · update unavailable"}{" "}
            ·{" "}
            <time dateTime={route.calculatedAt}>
              {new Date(route.calculatedAt).toLocaleTimeString("en-MY", {
                timeZone: "Asia/Kuala_Lumpur",
              })}{" "}
              MYT
            </time>
          </small>
        </>
      ) : (
        <p role="status">
          {!result
            ? "Checking road route…"
            : result.state === "waiting_for_volunteer_gps"
              ? "Waiting for a recent Volunteer GPS fix."
              : result.state === "waiting_for_citizen_gps"
                ? "Waiting for a recent Citizen GPS fix."
                : result.state === "positions_close"
                  ? "Volunteer GPS is near the submitted SOS location."
                  : result.state === "missing_destination"
                    ? "The submitted SOS location is unavailable."
                    : result.state === "unconfigured"
                      ? "Live routing requires the updated routing service."
                      : ["daily_limit", "provider_limit"].includes(result.state)
                        ? "Route request limit reached."
                        : result.state === "cooldown"
                          ? "Route refresh is temporarily rate-limited."
                          : "Road estimate unavailable."}
        </p>
      )}
    </div>
  );
}

// Handles Rescue Route Estimate for this feature.
export function RescueRouteEstimate({
  reference,
  pickup,
  enabled = true,
  volunteer = false,
}: {
  reference: string;
  pickup?: RescuePoint;
  enabled?: boolean;
  volunteer?: boolean;
}) {
  const offRoute = useRef(false);
  const result = useRescueRoute(enabled ? reference : undefined, offRoute);
  const [positions, setPositions] = useState<{
    reference: string;
    items: (Parameters<typeof GoogleBasemap>[0]["items"][number] & {
      accuracy: number;
    })[];
  }>();
  const [follow, setFollow] = useState(false);
  const [deviceFix, setDeviceFix] = useState<{
    reference: string;
    position: RescuePoint;
    accuracy: number;
  }>();
  const hasFreshSharedFix =
    positions?.reference === reference &&
    positions.items.some(
      (item) => item.liveMarker === "volunteer" && !item.stale,
    );
  useEffect(() => {
    if (
      !follow ||
      !enabled ||
      !hasFreshSharedFix ||
      !navigator.geolocation?.watchPosition
    )
      return;
    let watch: number | undefined;
    let expiry: number | undefined;
    let cancelled = false;
    // Handles sync for this feature.
    function sync() {
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      window.clearTimeout(expiry);
      watch = undefined;
      setDeviceFix(undefined);
      if (document.hidden) return;
      watch = navigator.geolocation.watchPosition(
        ({ coords, timestamp }) => {
          const position = { lat: coords.latitude, lng: coords.longitude };
          if (
            !cancelled &&
            !document.hidden &&
            validPoint(position) &&
            Date.now() - timestamp < 10_000
          ) {
            window.clearTimeout(expiry);
            setDeviceFix({ reference, position, accuracy: coords.accuracy });
            expiry = window.setTimeout(() => setDeviceFix(undefined), 10_000);
          }
        },
        () => {
          if (!cancelled) setDeviceFix(undefined);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8_000 },
      );
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelled = true;
      window.clearTimeout(expiry);
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [follow, enabled, reference, hasFreshSharedFix]);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let busy = false;
    // Handles read for this feature.
    async function read() {
      if (document.hidden || busy || controller.signal.aborted) return;
      window.clearTimeout(timer);
      busy = true;
      try {
        const response = await supabase
          .rpc("read_rescue_route_positions", { p_reference: reference })
          .abortSignal(
            AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)]),
          );
        if (response.error || !Array.isArray(response.data))
          throw Error("Positions unavailable");
        if (!controller.signal.aborted)
          setPositions({
            reference,
            items: response.data
              .filter(
                (fix) =>
                  (fix.participant === "citizen" ||
                    fix.participant === "volunteer") &&
                  validPoint({ lat: fix.latitude, lng: fix.longitude }) &&
                  Number.isFinite(Date.parse(fix.observed_at)),
              )
              .map((fix) => ({
                id: fix.participant,
                title:
                  fix.participant === "volunteer" ? "Volunteer" : "Citizen",
                kind: "volunteer",
                sample: false,
                liveMarker: fix.participant,
                accuracy: fix.accuracy,
                stale: rescueLocationIsStale(fix, Date.now()),
                position: { lat: fix.latitude, lng: fix.longitude },
                summary: "",
                meta: "",
                status: "",
              })),
          });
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
  const liveItems =
    enabled && positions?.reference === reference ? positions.items : [];
  const items = [...pickupMarker(pickup), ...liveItems];
  const freshVolunteer = liveItems.find(
    (item) => item.liveMarker === "volunteer" && !item.stale,
  );
  const activeRoute = freshVolunteer ? result?.route : undefined;
  const steps = useMemo(
    () => prepareRouteSteps(activeRoute?.steps),
    [activeRoute?.steps],
  );
  const following = volunteer && follow && !!freshVolunteer;
  const navigationFix =
    following && deviceFix?.reference === reference
      ? deviceFix
      : freshVolunteer;
  const guidance =
    volunteer &&
    steps &&
    navigationFix &&
    ["ready", "unchanged"].includes(result?.state ?? "")
      ? findRouteGuidance(steps, navigationFix.position, navigationFix.accuracy)
      : undefined;
  useEffect(() => {
    offRoute.current = guidance?.state === "off_route";
  }, [guidance?.state]);
  const directions =
    volunteer && validPoint(pickup)
      ? new URLSearchParams({
          api: "1",
          destination: `${pickup!.lat},${pickup!.lng}`,
          dir_action: "navigate",
        })
      : undefined;
  return (
    <section
      className="rf-live-location rf-rescue-map-card"
      aria-label="Route to submitted SOS location"
    >
      <h3>Route to submitted SOS location</h3>
      {guidance && (
        <div className="rf-route-guidance" aria-label="Next maneuver">
          {guidance.state === "ready" ? (
            <>
              <strong aria-live="polite">{guidance.instruction}</strong>
              <span>
                {guidance.metres < 20
                  ? "Ahead"
                  : `${Math.round(guidance.metres / 10) * 10} m ahead`}
              </span>
            </>
          ) : (
            <strong>
              {guidance.state === "off_route"
                ? "You appear off route. Waiting for a refreshed route."
                : "Turn guidance is waiting for a clearer GPS fix."}
            </strong>
          )}
        </div>
      )}
      {volunteer && activeRoute && !steps && (
        <small>Turn instructions are unavailable for this route.</small>
      )}
      {volunteer && (
        <button
          type="button"
          className="rf-button"
          aria-pressed={following}
          disabled={!freshVolunteer}
          onClick={() => setFollow((value) => !value)}
        >
          {following ? "Show whole route" : "Follow my position"}
        </button>
      )}
      {enabled && (
        <RouteEstimate
          result={
            result?.route && !activeRoute
              ? {
                  ...result,
                  state: "waiting_for_volunteer_gps",
                  route: undefined,
                }
              : result
          }
        />
      )}
      {(activeRoute || items.length > 0) && (
        <div className="volunteer-case-location-map rf-rescue-route-map">
          <GoogleBasemap
            items={
              following && navigationFix
                ? items.map((item) =>
                    item.liveMarker === "volunteer"
                      ? { ...item, position: navigationFix.position }
                      : item,
                  )
                : items
            }
            center={following ? navigationFix?.position : pickup}
            zoom={following ? 17 : 14}
            zoomControl
            onSelect={() => {}}
            route={activeRoute?.encoded}
            routeKey={reference}
            fitRoute={!following}
            fitItems={!following && !activeRoute}
            mapLabel="Road route to submitted SOS location"
          />
        </div>
      )}
      <RescueMapLegend />
      {directions && (
        <a
          className="volunteer-case-primary volunteer-case-route"
          href={`https://www.google.com/maps/dir/?${directions}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in Google Maps
        </a>
      )}
    </section>
  );
}
