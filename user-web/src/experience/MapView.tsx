import { useEffect, useState } from "react";
import "./MobileMap.css";
import { Link } from "react-router";
import {
  Crosshair,
  Home,
  MapPin,
  Minus,
  Plus,
  Radio,
  ShieldCheck,
  TriangleAlert,
  Waves,
} from "lucide-react";
import { awareness } from "../../../prototype/awareness";
import type { MapItem } from "../../../prototype/awareness";
import { publicCases } from "../../../prototype/scenario";
import type { Role } from "../../../prototype/scenario";
import { useScenario } from "./context";
import { Badge } from "./ui";

export function MapView({
  role = "citizen",
  compact = false,
  missionId,
}: {
  role?: Role;
  compact?: boolean;
  missionId?: string;
}) {
  const s = useScenario();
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
  const [zoom, setZoom] = useState(1);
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
  // Spread nearby schematic markers so each remains a reachable touch target.
  const plotted: { left: number; top: number }[] = [];
  const markerPositions = items.map((point) => {
    const origin = {
      left: Math.max(
        12,
        Math.min(88, 50 + (point.position.lng - 101.58) * 500),
      ),
      top: Math.max(18, Math.min(78, 53 - (point.position.lat - 3.05) * 500)),
    };
    const offsets = [
      [0, 0],
      [15, 0],
      [-15, 0],
      [0, 19],
      [15, 19],
      [-15, 19],
      [0, -19],
      [15, -19],
      [-15, -19],
    ];
    const options = offsets.map(([x, y]) => ({
      left: Math.max(10, Math.min(90, origin.left + x)),
      top: Math.max(18, Math.min(80, origin.top + y)),
    }));
    const result =
      options.find((p) =>
        plotted.every(
          (other) =>
            Math.abs(p.left - other.left) > 13 ||
            Math.abs(p.top - other.top) > 17,
        ),
      ) || options[0];
    plotted.push(result);
    return result;
  });
  function locate() {
    if (!navigator.geolocation) {
      setLocation("Location unavailable. Choose a Selangor area instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setLocation(
          `Position received · Accuracy ±${Math.round(position.coords.accuracy)} m. Map remains in the selected sample area.`,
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
  const icon = (kind: MapItem["kind"]) =>
    kind === "shelter" ? (
      <Home size={17} />
    ) : kind === "station" || kind === "rainfall" ? (
      <Waves size={17} />
    ) : kind === "case" ? (
      <ShieldCheck size={17} />
    ) : (
      <TriangleAlert size={17} />
    );
  return (
    <div
      className={`rf-map ${compact ? "compact" : ""} ${role === "admin" ? "rf-admin-map" : !compact ? "rf-ios-map" : ""}`}
    >
      <div
        className="rf-map-surface"
        role="region"
        aria-label="Interactive synthetic Selangor map"
      >
        <div
          className="rf-map-geography"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox="0 0 900 650"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <rect width="900" height="650" fill="#edf0ed" />
            <path
              d="M0 100L250 80 370 210 290 390 100 460 0 400Z M600 0L900 0 900 300 720 260 650 140Z M450 480L670 400 900 500 900 650 510 650Z"
              fill="#dce7db"
            />
            <path
              d="M0 260C150 180 240 310 350 290S500 160 580 260 700 400 900 370"
              fill="none"
              stroke="#b2d1df"
              strokeWidth="23"
            />
            <g fill="none" stroke="#fff" strokeWidth="12">
              <path d="M0 100L900 550M80 650L720 0M0 480L900 160M300 0L480 650M0 350L900 460" />
              <path
                d="M110 0L250 650M490 0L630 650M760 0L820 650M0 180L900 280"
                strokeWidth="6"
              />
            </g>
            <g fill="none" stroke="#cbd2d1" strokeWidth="1">
              <path d="M0 100L900 550M80 650L720 0M0 480L900 160M300 0L480 650M0 350L900 460M110 0L250 650M490 0L630 650M760 0L820 650M0 180L900 280" />
            </g>
            <path
              d="M0 590Q280 530 470 350T900 90"
              fill="none"
              stroke="#e5d5a8"
              strokeWidth="8"
            />
            {mode === "Flood" && (
              <path
                d="M350 200L570 180 650 300 510 380 340 310Z"
                fill="#d2b37c"
                fillOpacity=".24"
                stroke="#ad853d"
                strokeDasharray="6 5"
              />
            )}
            <g
              fill="#68766d"
              fontFamily="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
              fontSize="17"
            >
              <text x="100" y="150">
                Shah Alam
              </text>
              <text x="490" y="155">
                Subang Jaya
              </text>
              <text x="370" y="450">
                USJ
              </text>
              <text x="680" y="510">
                Puchong
              </text>
              <text x="170" y="560">
                Putra Heights
              </text>
            </g>
            <text x="160" y="295" fill="#54798b" fontSize="13">
              Sungai Damansara · schematic
            </text>
          </svg>
          {items.map((point, index) => (
            <button
              key={point.id}
              className={`rf-marker ${point.kind} ${point.status === 'High' ? 'priority-high' : point.status === 'Medium' ? 'priority-medium' : ''} ${selected === point.id ? "selected" : ""}`}
              style={{
                left: `${markerPositions[index].left}%`,
                top: `${markerPositions[index].top}%`,
              }}
              aria-label={`Select ${point.title}`}
              aria-pressed={selected === point.id}
              onClick={() => setSelected(point.id)}
            >
              {icon(point.kind)}
            </button>
          ))}
          <span className="rf-map-position" style={{ left: "52%", top: "57%" }}>
            <span />
            Selected area
          </span>
        </div>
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
            onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))}
          >
            <Plus />
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(1, z - 0.2))}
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
      {!compact && role !== "admin" && !item && !list && <button className="ios-map-overview" onClick={()=>setList(true)}><strong>{mode === "Cases" ? "Rescue cases" : "Flood map"}</strong><span>{items.length} sample items in this view</span></button>}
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
        Schematic sample map · Illustrative locations, not for navigation
      </span>
    </div>
  );
}
