// UI component for Map View.
import { Crosshair, MapPin, Minus, Plus, Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import type { MapItem } from "../../../../dev-mocks/awareness";
import { awareness } from "../../../../dev-mocks/awareness";
import type { Role } from "../../../../dev-mocks/scenario";
import { publicCases } from "../../../../dev-mocks/scenario";
import { useScenario } from "../../app/context";
import { Badge } from "../ui";
import { GoogleBasemap } from "./GoogleBasemap";
import { CitizenMap } from "./CitizenMap";

// Handles Map View for this feature.
export function MapView(props: {
  role?: Role;
  compact?: boolean;
  missionId?: string;
}) {
  if (
    (!props.role || props.role === "citizen" || props.role === "volunteer") &&
    !props.compact &&
    !props.missionId
  )
    return <CitizenMap />;
  return <OperationalMapView {...props} />;
}
// Handles Operational Map View for this feature.
function OperationalMapView({
  role = "citizen",
  compact = false,
  missionId,
}: {
  role?: Role;
  compact?: boolean;
  missionId?: string;
}) {
  const s = useScenario();
  const routeLocation = useLocation();
  const [mode, setMode] = useState(
    role === "volunteer" || missionId ? "Cases" : "Flood",
  );
  const [layer, setLayer] = useState("All layers");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<string | null>(
    compact ? null : missionId || null,
  );
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const [zoom, setZoom] = useState(12);
  const [center, setCenter] = useState<google.maps.LatLngLiteral>();
  const [location, setLocation] = useState(
    "Selected area · Subang Jaya, Selangor",
  );
  const [locating, setLocating] = useState(false);
  const [list, setList] = useState(false);
  const cases: MapItem[] = publicCases(s).map((c) => ({
    id: c.id,
    title: `${c.id} · ${c.area}`,
    kind: "case",
    position: c.position,
    summary: `${c.people} people reported · ${c.emergency}. Approximate area only.`,
    meta: `${c.status} · ${c.priority} priority`,
    status: c.priority,
    requestId: c.id,
  }));
  const mission = s.requests.find((r) => r.id === missionId);
  if (role === "admin") {
    cases.splice(
      0,
      cases.length,
      ...s.requests
        .filter(
          (r) => !["Rejected", "Cancelled", "Completed"].includes(r.status),
        )
        .map((r) => ({
          id: r.id,
          title: `${r.id} · ${r.area}`,
          kind: "case" as const,
          position: r.location,
          summary: `${r.people} people reported · ${r.emergency}`,
          meta: r.status,
          status: s.priorities[r.id]?.category || "Unassessed",
          requestId: r.id,
        })),
    );
  }
  if (
    mission &&
    (role === "admin" ||
      (role === "volunteer" && mission.volunteerId === "V-018"))
  ) {
    const existing = cases.find((c) => c.id === mission.id);
    if (existing) {
      existing.position = mission.location;
      existing.summary = mission.area;
    }
  }
  if (mission && role !== "citizen" && !cases.some((c) => c.id === mission.id))
    cases.push({
      id: mission.id,
      title: mission.id,
      kind: "case",
      position: mission.location,
      summary: mission.area,
      meta: mission.status,
      status: mission.status,
      requestId: mission.id,
    });
  const responders: MapItem[] =
    role === "admin" || !!missionId
      ? Object.entries(s.missionLocations || {})
          .filter(([id]) => role === "admin" || id === missionId)
          .map(([id, point]) => ({
            id: `responder-${id}`,
            title: `Volunteer latest position · ${id}`,
            kind: "volunteer",
            position: point.position,
            summary:
              "Synthetic last-reported position. This marker is not continuously live.",
            meta: `Reported ${new Date(point.time).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit" })} MYT`,
            status:
              clock - new Date(point.time).getTime() > 120000
                ? "Stale"
                : "Recent sample",
          }))
      : [];
  const items =
    mode === "Cases"
      ? [
          ...cases.filter(
            (c) =>
              (!missionId || c.id === missionId) &&
              (filter === "All" || c.status === filter),
          ),
          ...responders,
          ...(role === "admin"
            ? awareness.filter((i) => i.kind === "shelter")
            : []),
        ]
      : awareness.filter(
          (item) => layer === "All layers" || item.kind === layer,
        );
  const item = items.find((item) => item.id === selected);
  // Handles locate for this feature.
  function locate() {
    if (!navigator.geolocation) {
      setLocation("Location unavailable. Choose a Selangor area instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setCenter({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocation(
          `Position received · Accuracy ±${Math.round(position.coords.accuracy)} m. Map centred on this reading; sample markers remain illustrative.`,
        );
      },
      (error) => {
        setLocating(false);
        setLocation(
          error.code === 1
            ? "Location denied. The selected area remains available."
            : "Location timed out or unavailable. Try again or choose an area.",
        );
      },
      { timeout: 10000, maximumAge: 0 },
    );
  }
  return (
    <div
      className={`rf-map ${compact ? "compact" : ""} ${role === "admin" ? "rf-admin-map" : !compact ? "rf-ios-map" : ""}`}
    >
      <div
        className="rf-map-surface"
        role="region"
        aria-label="Interactive Selangor map"
      >
        <GoogleBasemap
          items={items}
          onSelect={setSelected}
          zoom={zoom}
          center={center}
        />
      </div>
      {!compact && (
        <div className="rf-map-toolbar">
          <div className="rf-segments" aria-label="Map mode">
            {["Flood", "Cases"].map((value) => (
              <button
                key={value}
                aria-pressed={value === mode}
                onClick={() => {
                  setMode(value);
                  setSelected(null);
                }}
              >
                {role === "admin"
                  ? value === "Flood"
                    ? "Flood & Weather"
                    : "Rescue Operations"
                  : value}
              </button>
            ))}
          </div>
          {mode === "Flood" ? (
            <select
              aria-label="Map layer"
              value={layer}
              onChange={(e) => {
                setLayer(e.target.value);
                setSelected(null);
              }}
            >
              <option>All layers</option>
              <option value="forecast">Forecast</option>
              <option value="warning">Official warnings</option>
              <option value="station">Water level</option>
              <option value="rainfall">Rainfall</option>
              <option value="shelter">Shelters / PPS</option>
            </select>
          ) : (
            <select
              aria-label="Priority filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {["All", "High", "Medium", "Low", "Unassessed"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {!compact && (
        <div className="rf-map-controls">
          <button
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(20, z + 1))}
          >
            <Plus />
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(3, z - 1))}
          >
            <Minus />
          </button>
          <button
            aria-label="Use my location"
            disabled={locating}
            onClick={locate}
          >
            <Crosshair />
          </button>
          <button
            aria-label="Show map items as list"
            onClick={() => setList((v) => !v)}
          >
            <Radio />
          </button>
        </div>
      )}
      {!compact && role !== "admin" && !item && !list && (
        <button className="ios-map-overview" onClick={() => setList(true)}>
          <strong>{mode === "Cases" ? "Rescue cases" : "Flood map"}</strong>
          <span>{items.length} sample items in this view</span>
        </button>
      )}
      {list && (
        <div className="rf-map-list">
          <h2>Visible map items</h2>
          {items.length ? (
            items.map((i) => (
              <button
                key={i.id}
                onClick={() => {
                  setSelected(i.id);
                  setList(false);
                }}
              >
                {i.title}
              </button>
            ))
          ) : (
            <p>No cases match this filter.</p>
          )}
        </div>
      )}
      {item && (
        <section className="rf-map-panel" aria-label="Selected map item">
          <div className="rf-row-heading">
            <Badge>{item.status}</Badge>
            <button className="rf-text" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
          <h2>{item.title}</h2>
          <p>{item.summary}</p>
          <small>{item.meta}</small>
          {item.requestId ? (
            role !== "citizen" && (
              <Link
                className="rf-button primary"
                state={navigationOrigin(routeLocation)}
                to={
                  role === "admin"
                    ? `/sos/${item.requestId}`
                    : `/volunteer/missions/${item.requestId}`
                }
              >
                View {role === "admin" ? "request" : "mission"}
              </Link>
            )
          ) : item.kind === "shelter" ? (
            <a
              className="rf-button secondary"
              href={`https://www.google.com/maps/dir/?api=1&destination=${item.position.lat},${item.position.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              Open Google Maps
            </a>
          ) : (
            <Link
              className="rf-button secondary"
              to={role === "admin" ? "/alerts" : `/alerts/${item.id}`}
            >
              View details
            </Link>
          )}
        </section>
      )}
      {!compact && (
        <p className="rf-map-caption">
          <MapPin size={14} />
          {location}
          {locating && " · Locating…"}
        </p>
      )}
      <span className="rf-map-attribution">
        Sample overlays · Water levels, warnings and cases are not live
      </span>
    </div>
  );
}
