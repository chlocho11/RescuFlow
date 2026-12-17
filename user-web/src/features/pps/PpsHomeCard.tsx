// UI component for Pps Home Card.
import { useEffect, useRef, useState } from "react";
import {
  Crosshair,
  House,
  MapPin,
  Navigation,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Link, useLocation } from "react-router";
import { homeAreas, type HomeArea } from "../../pages/citizen/homeAreas";
import { mapDestination, navigationOrigin } from "../../app/navigation";
import { UpdatedAt } from "../../components/data/UpdatedAt";
import {
  currentPpsLocation,
  ppsSource,
  ppsUpdatedEvent,
  type PpsSource,
} from "./ppsData";
import type { PpsPoint, PpsResult } from "./ppsRanking.mjs";
import "./PpsHomeCard.css";
import { localSnapshotRefreshAvailable } from "../../components/data/localRefreshAvailability";

// Handles Pps Home Card for this feature.
export function PpsHomeCard(props: { area: HomeArea; source?: PpsSource }) {
  return <PpsCard key={props.area} {...props} />;
}
// Handles Pps Card for this feature.
function PpsCard({
  area,
  source = ppsSource,
}: {
  area: HomeArea;
  source?: PpsSource;
}) {
  const location = useLocation();
  const [gps, setGps] = useState<PpsPoint>();
  const [result, setResult] = useState<PpsResult>();
  const [attempt, setAttempt] = useState(0),
    [busy, setBusy] = useState(false),
    [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true),
    lock = useRef(false);
  const refreshAvailable =
    source !== ppsSource || localSnapshotRefreshAvailable();
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    // Reuse an already-granted permission; do not interrupt Home with a prompt.
    // Handles reuse Location for this feature.
    async function reuseLocation() {
      let permission: PermissionStatus | undefined;
      try {
        permission = await navigator.permissions?.query({
          name: "geolocation",
        });
      } catch {
        return;
      }
      if (cancelled || permission?.state !== "granted" || lock.current) return;
      lock.current = true;
      setLocating(true);
      try {
        const point = await currentPpsLocation();
        if (!cancelled) {
          setResult(undefined);
          setGps(point);
        }
      } catch {
        /* The selected town remains the explicit fallback. */
      } finally {
        lock.current = false;
        if (!cancelled) setLocating(false);
      }
    }
    void reuseLocation();
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    // Handles reload for this feature.
    const reload = () => setAttempt((x) => x + 1);
    window.addEventListener(ppsUpdatedEvent, reload);
    return () => window.removeEventListener(ppsUpdatedEvent, reload);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const point = gps ?? { lat: homeAreas[area].lat, lng: homeAreas[area].lng };
    void source
      .load(point, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setResult(value);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Shelter information is unavailable. Try refreshing.");
      });
    return () => controller.abort();
  }, [area, gps, attempt, source]);
  // Handles refresh for this feature.
  async function refresh() {
    if (!refreshAvailable) return;
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await source.refresh();
      if (alive.current && source !== ppsSource) setAttempt((x) => x + 1);
    } catch {
      if (alive.current)
        setError("Couldn’t refresh shelters. Previous information is kept.");
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  // Handles locate for this feature.
  async function locate() {
    if (lock.current) return;
    lock.current = true;
    setLocating(true);
    setError("");
    try {
      const point = await currentPpsLocation();
      if (alive.current) {
        setResult(undefined);
        setGps(point);
      }
    } catch (issue) {
      if (alive.current) {
        if (gps) setResult(undefined);
        setGps(undefined);
        setError(
          issue instanceof Error ? issue.message : "Location unavailable.",
        );
      }
    } finally {
      lock.current = false;
      if (alive.current) setLocating(false);
    }
  }
  return (
    <section className="home-pps" aria-labelledby="home-pps-title">
      <header>
        <h2 id="home-pps-title">
          <House size={20} aria-hidden="true" />
          Nearest shelter
        </h2>
        <div className="home-pps-tools">
          <button
            type="button"
            aria-label="Use current location for shelters"
            title="Use current location"
            aria-busy={locating}
            aria-disabled={locating || busy}
            onClick={() => void locate()}
          >
            <Crosshair size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={
              refreshAvailable ? "Refresh shelters" : "Refresh unavailable"
            }
            title={
              refreshAvailable ? "Refresh shelters" : "Refresh unavailable"
            }
            disabled={!refreshAvailable}
            aria-busy={busy}
            aria-disabled={!refreshAvailable || busy || locating}
            onClick={() => void refresh()}
          >
            <RefreshCw size={19} aria-hidden="true" />
          </button>
        </div>
      </header>
      <p className="home-pps-origin">
        {gps ? "From your current location" : `From ${area}`} · Selangor &amp;
        Kuala Lumpur
      </p>
      {error && (
        <p className="home-pps-message" role="status">
          {error}
        </p>
      )}
      {!result ? (
        error ? (
          <p className="home-pps-empty">Shelter suggestions unavailable.</p>
        ) : (
          <div className="home-pps-loading" role="status">
            <RefreshCw size={20} aria-hidden="true" />
            <span className="ios-visually-hidden">
              Finding nearby shelters…
            </span>
          </div>
        )
      ) : result.options.length ? (
        <ol className="home-pps-options">
          {result.options.map((option) => (
            <li key={option.id}>
              <div className="home-pps-row-title">
                <h3>{option.name}</h3>
                <strong>{option.distanceKm.toFixed(1)} km</strong>
              </div>
              <p className="home-pps-area">
                {[option.mukim, option.district].filter(Boolean).join(" · ")}
              </p>
              <p className="home-pps-reason">
                {result.mode === "ai" && (
                  <Sparkles size={15} aria-label="AI explanation" />
                )}
                {option.reason}
              </p>
              <div className="home-pps-actions">
                <Link
                  aria-label={`View ${option.name} on map`}
                  state={navigationOrigin(location)}
                  to={mapDestination(area, "shelter", option.id)}
                >
                  <MapPin size={16} aria-hidden="true" />
                  View on map
                </Link>
                <a
                  aria-label={`Navigate to ${option.name}`}
                  href={`https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: `${option.position.lat},${option.position.lng}`, travelmode: "driving" })}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation size={16} aria-hidden="true" />
                  Navigate
                </a>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="home-pps-empty">
          No active flood shelters listed in the supported areas.
        </p>
      )}
      {result && (
        <details className="home-pps-details">
          <summary>About this suggestion</summary>
          <p>
            Nearest shelter in the JKM listing. Distance is a straight-line
            estimate; opening, acceptance and route safety must be confirmed
            with authorities.
          </p>
          <p>
            Occupancy is the percentage reported by JKM, not a count of
            available beds.
          </p>
          <UpdatedAt value={result.retrievedAt} />
          {result.options.map((option) => (
            <p key={option.id}>
              {option.name}
              <br />
              <UpdatedAt value={option.sourceUpdatedAt} />
            </p>
          ))}
          <a
            href="https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10&b=1"
            target="_blank"
            rel="noopener noreferrer"
          >
            JKM shelter information
          </a>
        </details>
      )}
    </section>
  );
}
