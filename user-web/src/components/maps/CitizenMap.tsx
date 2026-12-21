// UI component for Citizen Map.
import "./WaterLevelCard.css";
import { WaterLevelLegend } from "./WaterLevelLegend";
import { StationGauge } from "./StationGauge";
import { TownFilter } from "./TownFilter";
import { MapPuller } from "./MapPuller";
import {
  nearbyRadiusKm,
  townDistanceKm,
} from "../../pages/citizen/nearbyStationReadings";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CloudRain,
  CloudSun,
  Radar,
  Crosshair,
  RefreshCw,
  House,
  Layers,
  Minus,
  Pause,
  Play,
  Plus,
  Waves,
  X,
} from "lucide-react";

import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { Link, useLocation, useSearchParams } from "react-router";
import { SessionContext } from "../../app/context";
import { mapDestination } from "../../app/navigation";
import { homeAreas, resolveHomeArea } from "../../pages/citizen/homeData";
import type { HomeArea } from "../../pages/citizen/homeAreas";
import {
  forecastAreaRevision,
  saveForecastArea,
  selectedForecastArea,
  subscribeForecastArea,
  useSelectedForecastArea,
} from "../../pages/citizen/selectedForecastArea";
import {
  locateForecastTown,
  type LocatedForecastTown,
} from "../../pages/citizen/locateForecastTown";
import { FloodHubForecasts } from "./FloodHubForecasts";

import { GoogleBasemap } from "./GoogleBasemap";
import { useFlashFloodForecast } from "./flashFloodForecast";

import { JkmShelterCard } from "./JkmShelterCard";

import {
  citizenMapSource,
  classifyRainfall,
  stationReadingStatus,
} from "./citizenMapData";

import type {
  CitizenMapKind,
  CitizenMapRecord,
  CitizenMapSnapshot,
  CitizenMapSource,
} from "./citizenMapData";
import { UpdatedAt } from "../data/UpdatedAt";
import { radarZoom } from "./rainViewer";
import { useRainRadar } from "./useRainRadar";
import { animateMapReload } from "./animateMapReload";
import {
  monitoringUpdatedEvent,
  refreshMonitoring,
  useMonitoringRefresh,
} from "../data/monitoringRefresh";
import { monitoringRefreshAvailable } from "../data/monitoringRefresh";
import { ppsSource, ppsUpdatedEvent } from "../../features/pps/ppsData";

import { ForecastPlayback } from "./ForecastPlayback";
import type { RainForecastController, RainForecastState } from "./rainForecast";

const selangorForecastCenter = { lat: 3.25, lng: 101.48 };
const malaysiaForecastBounds = {
  south: 0.8,
  west: 98.8,
  north: 7.6,
  east: 119.6,
};

const radarTimeFormat = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const radarClockFormat = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

// Handles radar Duration for this feature.

function radarDuration(seconds: number) {
  const minutes = Math.max(0, Math.floor(seconds / 60));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

const layerOptions = [
  {
    kind: "station",
    label: "Water level",
    buttonLabel: "Water level",
    icon: Waves,
  },

  {
    kind: "rainfall",
    label: "Rainfall",
    buttonLabel: "Rainfall",
    icon: CloudRain,
  },

  {
    kind: "shelter",
    label: "Shelters",
    buttonLabel: "Shelters",
    icon: House,
  },

  {
    kind: "forecast",
    label: "Forecast",
    buttonLabel: "Forecast",
    icon: CloudSun,
  },
] as const;

const groupLabels: Record<CitizenMapKind, string> = {
  warning: "Flood warnings",
  station: "Water level",
  rainfall: "Rainfall",
  shelter: "Shelters",
  forecast: "Forecast",
  case: "Approved cases",
};

type Sheet =
  | { type: "list" }
  | { type: "details"; id: string; fromList: boolean };

// Handles list Summary for this feature.

function listSummary(record: CitizenMapRecord) {
  if (record.kind === "case") return `${record.summary} · ${record.meta}`;

  const reading = record.fields?.find((field) =>
    ["Level", "Rainfall", "Opening"].includes(field.label),
  )?.value;

  return `${reading || record.summary}${record.sample ? " · Example data · Not live" : ""}`;
}

// Handles Citizen Map for this feature.
export function CitizenMap({
  dataSource = citizenMapSource,
}: {
  dataSource?: CitizenMapSource;
}) {
  const [params, setParams] = useSearchParams();
  const savedArea = useSelectedForecastArea();
  const [revision, setRevision] = useState(forecastAreaRevision);
  const [deviceLocation, setDeviceLocation] = useState<LocatedForecastTown>();
  const applyingDeviceLocation = useRef(false);
  const path = useLocation().pathname;
  const jpsPilot =
    import.meta.env.DEV && path === "/map" && params.get("jps") === "klang";
  const area = params.has("area")
    ? resolveHomeArea(params.get("area"))
    : savedArea;
  useEffect(
    () =>
      subscribeForecastArea(() => {
        setRevision(forecastAreaRevision());
        if (applyingDeviceLocation.current) return;
        setDeviceLocation(undefined);
        const next = new URLSearchParams(params);
        next.set("area", selectedForecastArea(null));
        next.delete("record");
        next.delete("jps");
        if (next.toString() !== params.toString())
          setParams(next, { replace: true });
      }),
    [params, setParams],
  );
  // Handles select Device Location for this feature.
  function selectDeviceLocation(value: LocatedForecastTown) {
    applyingDeviceLocation.current = true;
    setDeviceLocation(value);
    const next = new URLSearchParams(params);
    next.set("area", value.area);
    next.delete("record");
    next.delete("jps");
    setParams(next, { replace: true });
    saveForecastArea(value.area);
    applyingDeviceLocation.current = false;
  }
  return (
    <CitizenMapWorkspace
      key={JSON.stringify([params.toString(), revision, savedArea])}
      dataSource={dataSource}
      params={params}
      area={area}
      jpsPilot={jpsPilot}
      initialLocation={
        deviceLocation?.area === area ? deviceLocation : undefined
      }
      onLocationSelected={selectDeviceLocation}
    />
  );
}
// Handles Citizen Map Workspace for this feature.
function CitizenMapWorkspace({
  dataSource,
  params,
  area,
  jpsPilot,
  initialLocation,
  onLocationSelected,
}: {
  dataSource: CitizenMapSource;
  params: URLSearchParams;
  area: HomeArea;
  jpsPilot: boolean;
  initialLocation?: LocatedForecastTown;
  onLocationSelected(value: LocatedForecastTown): void;
}) {
  const path = useLocation().pathname;
  const session = useContext(SessionContext)?.session;
  const routePrefix = path.startsWith("/volunteer/") ? "/volunteer" : "";
  const includeLocalRiver = path === "/map" || path === "/volunteer/map";

  const requestedCategory = params.get("category");
  const initialCategory: CitizenMapKind = layerOptions.some(
    (option) => option.kind === requestedCategory,
  )
    ? (requestedCategory as CitizenMapKind)
    : requestedCategory === "warning"
      ? "warning"
      : "station";
  const requestedRecord = params.get("record");

  const [data, setData] = useState<CitizenMapSnapshot | null>(null);
  const [displayTime, setDisplayTime] = useState(Date.now);

  const [error, setError] = useState(false);

  const [retry, setRetry] = useState(0);

  const [mode, setMode] = useState<"Flood" | "Cases">("Flood");

  const [priority, setPriority] = useState("All");

  const [filtersOpen, setFiltersOpen] = useState(false);

  const [sheet, setSheet] = useState<Sheet>(() =>
    requestedRecord
      ? { type: "details", id: requestedRecord, fromList: true }
      : { type: "list" },
  );

  const [expanded, setExpanded] = useState(
    !!requestedRecord || !!requestedCategory,
  );

  const [category, setCategory] = useState<CitizenMapKind>(initialCategory);
  const [activeStationId, setActiveStationId] = useState<string | null>(null);
  const [allWater, setAllWater] = useState(false);
  const [allRainfall, setAllRainfall] = useState(false);
  const [stationArea, setStationArea] = useState<HomeArea>(area);
  const [refreshing, setRefreshing] = useState(false);
  const monitoring = useMonitoringRefresh();
  const snapshotRefreshUnavailable =
    dataSource === citizenMapSource &&
    ["station", "rainfall", "shelter"].includes(category) &&
    !monitoringRefreshAvailable();
  const [shelterRefreshing, setShelterRefreshing] = useState(false);
  useEffect(() => {
    // Handles reload for this feature.
    const reload = () => setRetry((value) => value + 1);
    window.addEventListener(ppsUpdatedEvent, reload);
    return () => window.removeEventListener(ppsUpdatedEvent, reload);
  }, []);

  useEffect(() => {
    const reload = () => setRetry((value) => value + 1);
    window.addEventListener(monitoringUpdatedEvent, reload);
    return () => window.removeEventListener(monitoringUpdatedEvent, reload);
  }, []);
  const openedRecord = useRef(false);
  const [shelterArea, setShelterArea] = useState("all");

  const lifetime = useRef({ mounted: true, locationVersion: 0 });
  const locationAbort = useRef<AbortController | null>(null);

  const sheetRef = useRef<HTMLDivElement>(null);

  const listScroll = useRef(0);

  const toggleRef = useRef<HTMLButtonElement>(null);

  const [zoom, setZoom] = useState(
    jpsPilot ||
      (includeLocalRiver &&
        import.meta.env.DEV &&
        !!import.meta.env.VITE_LOCAL_JPS_PUBLISHABLE_KEY?.trim() &&
        area === "Klang")
      ? 10
      : 12,
  );

  const [center, setCenter] = useState<google.maps.LatLngLiteral>(
    () => initialLocation?.point ?? homeAreas[jpsPilot ? "Klang" : area],
  );
  const [radarEnabled, setRadarEnabled] = useState(false);
  const [forecastEnabled, setForecastEnabled] = useState(
    initialCategory === "forecast",
  );
  const [flashFloodEnabled, setFlashFloodEnabled] = useState(false);
  const [flashFloodZoom, setFlashFloodZoom] = useState(4);
  const [selectedFlashFloodId, setSelectedFlashFloodId] = useState<
    string | null
  >(null);
  const [forecastZoom, setForecastZoom] = useState(8);
  const [forecastState, setForecastState] = useState<RainForecastState | null>(
    null,
  );
  const forecastController = useRef<RainForecastController | null>(null);
  const forecastToggleRef = useRef<HTMLButtonElement>(null);
  const forecastActive = mode === "Flood" && forecastEnabled;
  const [radarCenter, setRadarCenter] =
    useState<google.maps.LatLngLiteral | null>(null);
  const radarAvailable = mode === "Flood";
  const radarActive = radarAvailable && radarEnabled && !forecastActive;
  const flashFloodActive =
    mode === "Flood" && flashFloodEnabled && !forecastActive && !radarActive;
  const flashFlood = useFlashFloodForecast(flashFloodActive);
  const selectedFlashFlood = flashFlood.zones.find(
    (zone) => zone.id === selectedFlashFloodId,
  );
  const radar = useRainRadar(radarActive, radarCenter ?? center);

  const [locating, setLocating] = useState(false);

  const [locationMessage, setLocationMessage] = useState(() =>
    initialLocation
      ? `Selected town: ${initialLocation.area} · Location accuracy ±${Math.round(initialLocation.accuracy)} m · Recorded ${new Date(initialLocation.observedAt).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit" })} MYT`
      : "",
  );

  useEffect(() => {
    const state = lifetime.current;

    state.mounted = true;

    return () => {
      state.mounted = false;
      state.locationVersion++;
      locationAbort.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    setRefreshing(true);
    void dataSource
      .load({ signal: controller.signal, includeLocalRiver })
      .then((snapshot) => {
        if (!controller.signal.aborted) {
          const failedKinds = new Set<CitizenMapKind>();
          if (snapshot.riverUnavailable) failedKinds.add("station");
          if (snapshot.rainfallUnavailable) failedKinds.add("rainfall");
          if (snapshot.sheltersUnavailable) failedKinds.add("shelter");
          const refreshFailed =
            retry > 0 &&
            (snapshot.status === "unavailable" || failedKinds.size > 0);
          setData((previous) => {
            if (!previous) return snapshot;
            if (
              refreshFailed &&
              snapshot.status === "unavailable" &&
              !snapshot.records.length
            )
              return previous;
            const currentIds = new Set(
              snapshot.records.map((record) => record.id),
            );
            const retained = refreshFailed
              ? previous.records.filter(
                  (record) =>
                    failedKinds.has(record.kind) && !currentIds.has(record.id),
                )
              : [];
            const nextRecords = retained.length
              ? [...snapshot.records, ...retained]
              : snapshot.records;
            // Keep the marker inputs stable when reload returns the same public records.
            const records =
              JSON.stringify(previous.records) === JSON.stringify(nextRecords)
                ? previous.records
                : nextRecords;
            return { ...snapshot, records };
          });
          setError(refreshFailed);
          const requestedStation = snapshot.records.find(
            (record) =>
              record.id === requestedRecord &&
              (record.waterLevel || record.rainfall || record.shelter),
          );
          if (requestedStation && !openedRecord.current) {
            openedRecord.current = true;
            pickRecord(requestedStation);
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false);
      });

    return () => controller.abort();
  }, [dataSource, retry, includeLocalRiver, requestedRecord]);

  // Age only the visual condition; this does not retrieve JPS or schedule ingestion.
  useEffect(() => {
    const timer = window.setInterval(() => setDisplayTime(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const snapshotRecords = data?.records;
  const records = useMemo(
    () =>
      (snapshotRecords ?? [])
        .filter((record) => record.kind !== "forecast")
        .map((record) => {
          const reading = record.waterLevel;
          if (
            !reading ||
            reading.condition === "unknown" ||
            stationReadingStatus(record, displayTime) === "Recent"
          )
            return record;
          return {
            ...record,
            waterLevel: { ...reading, condition: "unknown" as const },
          };
        }),
    [snapshotRecords, displayTime],
  );

  const items = useMemo(
    () =>
      records.filter((item) => {
        if (mode === "Cases")
          return (
            !!session &&
            item.kind === "case" &&
            (priority === "All" || item.status === priority)
          );
        if (item.kind === "case" || item.kind !== category) return false;
        if (
          item.shelter &&
          shelterArea !== "all" &&
          item.shelter.state !== shelterArea
        )
          return false;
        const district = item.waterLevel?.district ?? item.rainfall?.district;
        if (
          district &&
          !(category === "station" && allWater) &&
          !(category === "rainfall" && allRainfall)
        ) {
          const town = homeAreas[stationArea];
          if (item.id === requestedRecord && stationArea === area) return true;
          return (
            district.trim().toLowerCase() === town.district.toLowerCase() &&
            (stationArea === town.district ||
              townDistanceKm(town, item.position) <= nearbyRadiusKm)
          );
        }
        return true;
      }),
    [
      records,
      mode,
      session,
      category,
      priority,
      shelterArea,
      stationArea,
      allWater,
      allRainfall,
      requestedRecord,
      area,
    ],
  );

  const selected =
    sheet.type === "details"
      ? records.find(
          (item) => item.id === sheet.id && (item.kind !== "case" || !!session),
        )
      : undefined;

  const sortCentre =
    homeAreas[
      category === "station" || category === "rainfall" ? stationArea : area
    ];
  const listItems = [...items].sort(
    (a, b) =>
      townDistanceKm(sortCentre, a.position) -
        townDistanceKm(sortCentre, b.position) ||
      a.title.localeCompare(b.title),
  );

  useLayoutEffect(() => {
    if (!expanded || !activeStationId || sheet.type !== "list") return;
    const row = sheetRef.current?.querySelector<HTMLElement>(
      '[data-selected-station="true"]',
    );
    row?.scrollIntoView?.({
      block: "nearest",
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [expanded, activeStationId, sheet]);

  // Handles open Sheet for this feature.

  function openSheet(next: Sheet) {
    setSheet(next);
    setExpanded(true);
    setFiltersOpen(false);
  }

  useLayoutEffect(() => {
    if (!activeStationId && sheet.type === "list" && sheetRef.current)
      sheetRef.current.scrollTop = listScroll.current;
  }, [sheet, activeStationId]);

  useEffect(() => {
    // Handles escape for this feature.
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (filtersOpen) setFiltersOpen(false);
        else {
          setExpanded(false);
          toggleRef.current?.focus({ preventScroll: true });
        }
      }
    };

    document.addEventListener("keydown", escape);

    return () => document.removeEventListener("keydown", escape);
  }, [filtersOpen]);

  // Handles toggle Layer for this feature.

  function toggleLayer(kind: CitizenMapKind) {
    if (kind === "forecast") {
      setRadarEnabled(false);
      setForecastEnabled((value) => !value);
      setForecastZoom(8);
      setExpanded(true);
      setForecastState(null);
      if (category === "forecast") setCategory("station");
      return;
    }
    setForecastEnabled(false);
    setRadarEnabled(false);
    setCategory(kind);
    setActiveStationId(null);
    listScroll.current = 0;
    openSheet({ type: "list" });
  }

  // Handles locate for this feature.

  function locate() {
    setLocating(true);
    setLocationMessage("");
    const version = ++lifetime.current.locationVersion;
    const selectionRevision = forecastAreaRevision();
    locationAbort.current?.abort();
    const controller = new AbortController();
    locationAbort.current = controller;
    // Handles current for this feature.
    const current = () =>
      !controller.signal.aborted &&
      lifetime.current.mounted &&
      version === lifetime.current.locationVersion &&
      selectionRevision === forecastAreaRevision();
    void locateForecastTown(controller.signal)
      .then((value) => {
        if (current()) onLocationSelected(value);
      })
      .catch((issue) => {
        if (current())
          setLocationMessage(
            issue instanceof Error
              ? issue.message
              : "Location is unavailable. Choose a town manually.",
          );
      })
      .finally(() => {
        if (current()) setLocating(false);
      });
  }

  // Handles pick Record for this feature.

  function pickRecord(record: CitizenMapRecord, fromPin = false) {
    listScroll.current = sheetRef.current?.scrollTop || 0;
    if (record.waterLevel || record.rainfall || record.shelter) {
      setActiveStationId(record.id);
      setCenter({ ...record.position });
      setZoom(15);
      setCategory(record.kind);

      setSheet({ type: "list" });
      setExpanded(fromPin);
      setFiltersOpen(false);
      if (!fromPin) toggleRef.current?.focus({ preventScroll: true });
      return;
    }

    openSheet({ type: "details", id: record.id, fromList: true });
  }

  return (
    <div
      className={`citizen-map${expanded && !radarActive && !forecastActive ? " has-expanded-sheet" : ""}${mode === "Cases" && sheet.type === "list" ? " has-case-pins" : ""}${radarActive ? " has-radar" : ""}${forecastActive || flashFloodActive ? " has-forecast" : ""}`}
    >
      <h1 className="citizen-map-sr">Flood map</h1>

      <div className="citizen-map-basemap">
        <GoogleBasemap
          overviewBounds={flashFloodActive ? malaysiaForecastBounds : undefined}
          onOverviewZoom={setFlashFloodZoom}
          flashFloodZones={flashFlood.zones}
          onFlashFloodSelect={setSelectedFlashFloodId}
          items={forecastActive || radarActive || flashFloodActive ? [] : items}
          activeStationId={
            radarActive || forecastActive ? null : activeStationId
          }
          onSelect={(id) => {
            if (radarActive || forecastActive) return;
            const record = data?.records.find((item) => item.id === id);
            if (record?.waterLevel || record?.rainfall || record?.shelter) {
              pickRecord(record, true);
              return;
            }
            if (record) setCategory(record.kind);
            openSheet({ type: "details", id, fromList: false });
          }}
          zoom={
            forecastActive
              ? forecastZoom
              : radarActive
                ? radarZoom
                : flashFloodActive
                  ? flashFloodZoom
                  : zoom
          }
          center={forecastActive ? selangorForecastCenter : center}
          publicMarkers
          radarMode={radarActive}
          radarFrame={radarActive ? radar.frame : undefined}
          forecastMode={forecastActive}
          mapLabel={
            forecastActive
              ? "Google map of Selangor rain forecast"
              : flashFloodActive
                ? "Google map of Malaysia flash flood forecast"
                : "Google map of Selangor"
          }
          onForecastState={setForecastState}
          forecastControllerRef={forecastController}
          onForecastZoom={forecastActive ? setForecastZoom : undefined}
          onViewportCenter={radarActive ? setRadarCenter : undefined}
        />
        {radarActive && (
          <a
            className="map-radar-credit"
            aria-label="Weather data by RainViewer"
            href="https://www.rainviewer.com/"
            target="_blank"
            rel="noreferrer"
          >
            RainViewer
          </a>
        )}
      </div>

      {!routePrefix && session && (
        <div className="citizen-map-modes" role="group" aria-label="Map mode">
          {(["Flood", "Cases"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
                setFlashFloodEnabled(false);
                setSelectedFlashFloodId(null);
                setForecastEnabled(false);
                setRadarEnabled(false);
                setCategory(value === "Cases" ? "case" : "station");
                setSheet({ type: "list" });
                setExpanded(false);
                listScroll.current = 0;
              }}
            >
              {value}
            </button>
          ))}
        </div>
      )}

      {mode === "Flood" ? (
        <div
          className="citizen-map-flood-layers"
          role="group"
          aria-label="Flood map layers"
        >
          {radarAvailable && (
            <button
              className="citizen-map-tool citizen-map-layer-button"
              type="button"
              title="Rain radar"
              aria-label="Rain radar"
              aria-pressed={radarActive}
              onClick={() => {
                setRadarCenter(null);
                setExpanded(true);
                setFlashFloodEnabled(false);
                setSelectedFlashFloodId(null);
                setForecastEnabled(false);
                setRadarEnabled((value) => !value);
              }}
            >
              <Radar size={22} aria-hidden="true" />
              <span>Radar</span>
            </button>
          )}
          {layerOptions.map(({ kind, label, buttonLabel, icon: Icon }) => (
            <button
              key={kind}
              type="button"
              ref={kind === "forecast" ? forecastToggleRef : undefined}
              className="citizen-map-tool citizen-map-layer-button"
              title={buttonLabel}
              aria-label={label}
              aria-pressed={
                kind === "forecast"
                  ? forecastActive
                  : !radarActive &&
                    !forecastActive &&
                    !flashFloodActive &&
                    category === kind
              }
              onClick={() => {
                setFlashFloodEnabled(false);
                setSelectedFlashFloodId(null);
                toggleLayer(kind);
              }}
            >
              <Icon size={22} aria-hidden="true" />
              <span>{buttonLabel}</span>
            </button>
          ))}
          <button
            type="button"
            className="citizen-map-tool citizen-map-layer-button"
            aria-label="Flash flood forecast"
            aria-pressed={flashFloodActive}
            onClick={() => {
              setForecastEnabled(false);
              setRadarEnabled(false);
              setExpanded(false);
              setSelectedFlashFloodId(null);
              setFlashFloodEnabled(!flashFloodActive);
            }}
          >
            <Layers size={22} aria-hidden="true" />
            <span>Flash flood</span>
          </button>
        </div>
      ) : (
        <aside className="citizen-map-filters">
          <button
            className="citizen-map-tool citizen-map-layer-toggle"
            type="button"
            aria-label="Layers"
            aria-expanded={filtersOpen}
            aria-controls="citizen-map-layer-panel"
            onClick={() => setFiltersOpen((value) => !value)}
          >
            <Layers size={21} />
            {filtersOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {filtersOpen && (
            <div
              className="citizen-map-layer-panel"
              id="citizen-map-layer-panel"
            >
              <h2>Case priority</h2>

              {["All", "High", "Medium", "Low", "Unassessed"].map((value) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="case-priority"
                    checked={priority === value}
                    onChange={() => {
                      setPriority(value);
                    }}
                  />
                  <span>{value}</span>
                </label>
              ))}

              {data?.records.some((record) => record.sample) && (
                <small>Example data · Not live</small>
              )}
            </div>
          )}
        </aside>
      )}

      {mode === "Cases" && (
        <aside className="citizen-priority-legend" aria-label="Case urgency">
          {["High", "Medium", "Low"].map((label) => (
            <span
              className={`citizen-map-urgency is-${label.toLowerCase()}`}
              key={label}
            >
              <span aria-hidden="true" />
              {label}
            </span>
          ))}
        </aside>
      )}

      <div className="citizen-map-controls" aria-label="Map controls">
        <div className="citizen-map-zoom">
          <button
            className="citizen-map-tool"
            type="button"
            aria-label="Zoom in"
            disabled={radarActive || (forecastActive && forecastZoom >= 10)}
            onClick={() =>
              forecastActive
                ? setForecastZoom((value) => Math.min(10, value + 1))
                : flashFloodActive
                  ? setFlashFloodZoom((value) => Math.min(20, value + 1))
                  : setZoom((value) => Math.min(20, value + 1))
            }
          >
            <Plus />
          </button>
          <button
            className="citizen-map-tool"
            type="button"
            aria-label="Zoom out"
            disabled={radarActive || (forecastActive && forecastZoom <= 4)}
            onClick={() =>
              forecastActive
                ? setForecastZoom((value) => Math.max(4, value - 1))
                : flashFloodActive
                  ? setFlashFloodZoom((value) => Math.max(2, value - 1))
                  : setZoom((value) => Math.max(3, value - 1))
            }
          >
            <Minus />
          </button>
        </div>

        <button
          className="citizen-map-tool"
          type="button"
          aria-label="Use my location"
          disabled={locating || forecastActive}
          onClick={locate}
        >
          <Crosshair />
        </button>
      </div>

      {flashFloodActive && (
        <section
          className="map-playback-sheet map-flash-flood-sheet"
          aria-label="Flash flood forecast"
        >
          <h2>
            {selectedFlashFlood
              ? `${selectedFlashFlood.likelihood} flash flood`
              : "Flash flood forecast"}
          </h2>
          {selectedFlashFlood ? (
            <p role="status">
              Expires{" "}
              <time dateTime={selectedFlashFlood.expiresAt}>
                {new Intl.DateTimeFormat("en-MY", {
                  timeZone: "Asia/Kuala_Lumpur",
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(selectedFlashFlood.expiresAt))}{" "}
                MYT
              </time>
            </p>
          ) : (
            <p role="status">
              {flashFlood.status === "loading"
                ? "Loading forecast…"
                : flashFlood.status === "unavailable"
                  ? "Flash flood forecast unavailable."
                  : flashFlood.zones.length
                    ? "Tap a shaded area to see its forecast."
                    : "No active flash flood forecast areas."}
            </p>
          )}
          <small>Google Flood Forecasting · Regional model forecast</small>
        </section>
      )}
      {(forecastActive || radarActive) && (
        <section className="map-playback-sheet">
          <MapPuller
            expanded={expanded}
            setExpanded={setExpanded}
            controls="playback-content"
          />
          <div
            id="playback-content"
            className="playback-content"
            data-expanded={expanded}
            inert={!expanded}
          >
            <div>
              {forecastActive && (
                <ForecastPlayback
                  state={forecastState}
                  onHour={(index) => forecastController.current?.setHour(index)}
                  onRetry={() => forecastController.current?.retry()}
                />
              )}
              {radarActive && (
                <section
                  className="citizen-map-radar"
                  aria-label="Radar playback"
                >
                  <div className="citizen-map-sheet-header">
                    <h2>Rain radar</h2>
                    <button
                      className="map-panel-reload"
                      type="button"
                      aria-label="Reload radar"
                      onClick={(event) => {
                        animateMapReload(event.currentTarget);
                        radar.reload();
                      }}
                    >
                      <RefreshCw size={18} />
                    </button>
                  </div>
                  <div>
                    {radar.status && <p role="status">{radar.status}</p>}
                    {radar.frame && Array.isArray(radar.frames) && (
                      <>
                        <div className="citizen-map-radar-stamp">
                          <span>
                            {radarDuration(
                              Date.now() / 1000 - radar.frame.time,
                            )}{" "}
                            ago
                          </span>
                          <time
                            dateTime={new Date(
                              radar.frame.time * 1000,
                            ).toISOString()}
                            title={radarTimeFormat.format(
                              radar.frame.time * 1000,
                            )}
                          >
                            {radarClockFormat.format(radar.frame.time * 1000)}{" "}
                            MYT
                          </time>
                        </div>
                        <div className="citizen-map-radar-playback">
                          <button
                            type="button"
                            disabled={radar.frames.length < 2}
                            onClick={radar.togglePlayback}
                            aria-label={
                              radar.playing ? "Pause radar" : "Play radar"
                            }
                          >
                            {radar.playing ? (
                              <Pause size={18} aria-hidden="true" />
                            ) : (
                              <Play size={18} aria-hidden="true" />
                            )}
                          </button>
                          <div className="citizen-map-radar-timeline">
                            <div
                              className="citizen-map-radar-endpoints"
                              aria-hidden="true"
                            >
                              <span>
                                {radar.frames.length > 1
                                  ? `−${radarDuration(radar.frames[radar.frames.length - 1].time - radar.frames[0].time)}`
                                  : "One frame"}
                              </span>
                              <span>Latest</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={radar.frames.length - 1}
                              value={radar.index}
                              disabled={radar.frames.length < 2}
                              aria-label="Radar frame"
                              aria-valuetext={`${radarTimeFormat.format(radar.frame.time * 1000)} MYT`}
                              style={
                                {
                                  "--radar-progress": `${(100 * radar.index) / Math.max(1, radar.frames.length - 1)}%`,
                                } as CSSProperties
                              }
                              onChange={(event) =>
                                radar.seek(Number(event.target.value))
                              }
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        </section>
      )}

      {!forecastActive &&
        !flashFloodActive &&
        (error ||
          data?.status === "unavailable" ||
          locationMessage ||
          locating ||
          data?.snapshotLabel) && (
          <div className="citizen-map-notice" role="status">
            <span>
              {error
                ? data?.records.length
                  ? "Couldn’t refresh map information. Showing the last available data."
                  : "Map information could not load."
                : locating
                  ? "Finding your location…"
                  : locationMessage ||
                    data?.snapshotLabel ||
                    "Flood information unavailable."}
            </span>

            {error && (
              <button
                type="button"
                disabled={refreshing}
                onClick={() => {
                  if (sheetRef.current) animateMapReload(sheetRef.current);
                  setError(false);
                  setRetry((value) => value + 1);
                }}
              >
                Retry
              </button>
            )}

            {locationMessage && (
              <button
                type="button"
                aria-label="Dismiss location message"
                onClick={() => setLocationMessage("")}
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}

      {!radarActive &&
        !forecastActive &&
        !flashFloodActive &&
        (mode === "Flood" || sheet.type === "details") && (
          <section
            className={`citizen-map-sheet${expanded ? " is-expanded" : ""}`}
            aria-label="Map information"
          >
            <MapPuller
              buttonRef={toggleRef}
              controls="citizen-map-sheet-content"
              expanded={expanded}
              setExpanded={setExpanded}
            />

            <div
              ref={sheetRef}
              className="citizen-map-sheet-content"
              id="citizen-map-sheet-content"
              aria-hidden={!expanded}
              inert={!expanded}
            >
              <div className="citizen-map-sheet-header">
                {sheet.type === "details" && (
                  <button
                    type="button"
                    className="citizen-map-back"
                    aria-label={
                      mode === "Cases" ? "Close case preview" : "Back to list"
                    }
                    onClick={() => {
                      openSheet({ type: "list" });
                      if (mode === "Cases") setExpanded(false);
                    }}
                  >
                    <ArrowLeft size={20} />
                  </button>
                )}

                <h2>{groupLabels[category]}</h2>
                <button
                  className="map-panel-reload"
                  type="button"
                  aria-label={
                    snapshotRefreshUnavailable
                      ? "Refresh unavailable"
                      : "Reload map information"
                  }
                  title={
                    snapshotRefreshUnavailable
                      ? "Refresh unavailable"
                      : "Reload map information"
                  }
                  disabled={snapshotRefreshUnavailable}
                  aria-busy={refreshing || monitoring.busy || shelterRefreshing}
                  aria-disabled={
                    snapshotRefreshUnavailable ||
                    refreshing ||
                    monitoring.busy ||
                    shelterRefreshing
                  }
                  onClick={(event) => {
                    if (
                      snapshotRefreshUnavailable ||
                      refreshing ||
                      monitoring.busy ||
                      shelterRefreshing
                    )
                      return;
                    animateMapReload(event.currentTarget);
                    if (
                      dataSource === citizenMapSource &&
                      ["station", "rainfall", "shelter"].includes(category)
                    ) {
                      void refreshMonitoring().catch(() => {});
                    } else if (
                      dataSource === citizenMapSource &&
                      category === "shelter"
                    ) {
                      setShelterRefreshing(true);
                      setError(false);
                      void ppsSource
                        .refresh()
                        .catch(() => setError(true))
                        .finally(() => setShelterRefreshing(false));
                    } else {
                      setError(false);
                      setRetry((value) => value + 1);
                    }
                  }}
                >
                  <RefreshCw size={18} aria-hidden="true" />
                </button>
              </div>
              <span className="ios-visually-hidden" role="status">
                {refreshing && retry > 0 ? "Refreshing map information…" : ""}
              </span>
              {(category === "station" || category === "rainfall") &&
                monitoring.message && (
                  <span className="ios-visually-hidden" role="status">
                    {monitoring.message}
                  </span>
                )}

              {sheet.type === "list" ? (
                <>
                  {category === "shelter" && (
                    <div
                      className="shelter-area-options"
                      role="group"
                      aria-label="Shelter area"
                    >
                      {[
                        ["all", "All areas"],
                        ["SEL", "Selangor"],
                        ["WLH", "Kuala Lumpur"],
                      ].map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={shelterArea === key}
                          onClick={() => setShelterArea(key)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  {(category === "station" || category === "rainfall") && (
                    <div className="citizen-rain-filter">
                      {category === "station" && <WaterLevelLegend />}
                      <TownFilter
                        allowAll
                        value={
                          (category === "station" ? allWater : allRainfall)
                            ? "All stations"
                            : stationArea
                        }
                        onChange={(town) => {
                          if (category === "station")
                            setAllWater(town === "All stations");
                          if (category === "rainfall")
                            setAllRainfall(town === "All stations");
                          if (town === "All stations") {
                            setCenter(selangorForecastCenter);
                            setZoom(8);
                            setActiveStationId(null);
                            return;
                          }
                          setStationArea(town);
                          setCenter(homeAreas[town]);
                          setZoom(12);
                          setActiveStationId(null);
                        }}
                      />
                    </div>
                  )}
                  {path === "/map" && category === "warning" && expanded && (
                    <FloodHubForecasts
                      area={resolveHomeArea(params.get("area"))}
                    />
                  )}
                  {category === "warning" && data?.officialWarningCheck ? (
                    <div>
                      <p>{data.officialWarningCheck.description}</p>
                      <a
                        href={data.officialWarningCheck.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open official JPS Flood Alert
                      </a>
                    </div>
                  ) : category === "station" && data?.riverUnavailable ? (
                    <p>Water level readings are unavailable.</p>
                  ) : category === "rainfall" && data?.rainfallUnavailable ? (
                    <p>Rainfall readings are unavailable.</p>
                  ) : category === "shelter" && data?.sheltersUnavailable ? (
                    <p>
                      Shelter information could not be verified.{" "}
                      <a
                        href="https://infobencanajkmv2.jkm.gov.my/landing/index.php"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Check JKM
                      </a>
                    </p>
                  ) : (
                    !listItems.length && (
                      <p>
                        {error
                          ? "Map information could not load."
                          : data
                            ? category === "shelter"
                              ? "No active shelters reported in this area."
                              : "No information available in this category."
                            : "Loading map information…"}
                      </p>
                    )
                  )}
                  <div className="citizen-map-list-group">
                    {listItems.map((record) =>
                      record.shelter ? (
                        <JkmShelterCard
                          key={record.id}
                          record={record}
                          onViewMap={() => pickRecord(record)}
                        />
                      ) : record.waterLevel ? (
                        <button
                          className={`water-level-card citizen-water-row is-${record.waterLevel.condition}`}
                          aria-pressed={record.id === activeStationId}
                          data-selected-station={record.id === activeStationId}
                          key={record.id}
                          type="button"
                          onClick={() => pickRecord(record)}
                        >
                          <span className="wl-top">
                            <strong>{record.title}</strong>
                            <span className="wl-badge">
                              {record.waterLevel.levelM === null
                                ? "No reading"
                                : stationReadingStatus(record, displayTime) ===
                                    "Stale"
                                  ? "Stale"
                                  : record.waterLevel.condition === "unknown"
                                    ? "Unclassified"
                                    : record.waterLevel.condition}
                            </span>
                          </span>
                          <StationGauge reading={record.waterLevel} />
                          <span className="wl-top wl-value">
                            <b>
                              {record.waterLevel.levelM === null
                                ? "—"
                                : `${record.waterLevel.levelM.toFixed(2)} m`}
                            </b>
                            <small>{record.waterLevel.district}</small>
                          </span>
                          {record.waterLevel.thresholds && (
                            <span className="wl-cutoffs">
                              Alert{" "}
                              {record.waterLevel.thresholds.alertM.toFixed(2)} ·
                              Warning{" "}
                              {record.waterLevel.thresholds.warningM.toFixed(2)}{" "}
                              · Danger{" "}
                              {record.waterLevel.thresholds.dangerM.toFixed(2)}{" "}
                              m
                            </span>
                          )}
                          <UpdatedAt value={record.waterLevel.observedAt} />
                        </button>
                      ) : record.rainfall ? (
                        <button
                          className="water-level-card citizen-water-row rain-station-card"
                          aria-pressed={record.id === activeStationId}
                          data-selected-station={record.id === activeStationId}
                          key={record.id}
                          type="button"
                          onClick={() => pickRecord(record)}
                        >
                          <span className="wl-heading">
                            <CloudRain size={32} aria-hidden="true" />
                            <span>
                              <strong>{record.title}</strong>
                              <small>{record.rainfall.district}</small>
                            </span>
                          </span>
                          <span className="wl-reading">
                            <span
                              className={`wl-badge is-${classifyRainfall(record.rainfall.oneHourMm).toLowerCase()}`}
                            >
                              {classifyRainfall(record.rainfall.oneHourMm)}
                            </span>
                            <span className="rain-hour-value">
                              <b>
                                {record.rainfall.oneHourMm === null
                                  ? "Unavailable"
                                  : `${record.rainfall.oneHourMm.toFixed(1)} mm`}
                              </b>
                            </span>
                          </span>
                          <UpdatedAt value={record.rainfall.observedAt} />
                        </button>
                      ) : (
                        <button
                          className="citizen-map-list-row"
                          key={record.id}
                          type="button"
                          onClick={() => pickRecord(record)}
                        >
                          <span>
                            <strong>{record.title}</strong>
                            <small>{listSummary(record)}</small>
                          </span>
                          <ChevronRight size={18} />
                        </button>
                      ),
                    )}
                  </div>
                </>
              ) : selected ? (
                <div className="citizen-map-details">
                  <h3>{selected.title}</h3>

                  <p>{selected.summary}</p>

                  {selected.kind === "case" && (
                    <strong>
                      {selected.status === "Unassessed"
                        ? "Urgency unassessed"
                        : selected.status + " urgency"}
                    </strong>
                  )}
                  {selected.kind !== "case" && selected.fields && (
                    <dl>
                      {selected.fields
                        .filter((field) => field.label !== "Source")
                        .map((field) => (
                          <div key={field.label}>
                            <dt>{field.label}</dt>
                            <dd>{field.value}</dd>
                          </div>
                        ))}
                    </dl>
                  )}

                  {selected.kind === "case" ? (
                    <small className="citizen-map-provenance">
                      {selected.meta}
                    </small>
                  ) : (
                    <UpdatedAt
                      value={
                        selected.waterLevel?.observedAt ??
                        selected.rainfall?.observedAt ??
                        selected.shelter?.sourceUpdatedAt
                      }
                    />
                  )}
                  {selected.sample && <small>Example data · Not live</small>}
                  {selected.status === "Stale" && (
                    <small role="status">
                      Reading is not current. Check the update time.
                    </small>
                  )}

                  {selected.kind === "shelter" ? (
                    <a
                      className="citizen-map-action"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selected.position.lat},${selected.position.lng}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open Google Maps
                    </a>
                  ) : selected.detailPath ? (
                    <Link
                      className={`citizen-map-action${selected.kind === "warning" ? " is-warning" : ""}`}
                      to={`${routePrefix}${selected.detailPath}`}
                      state={{
                        returnTo:
                          routePrefix +
                          mapDestination(
                            resolveHomeArea(params.get("area")),
                            selected.kind,
                            selected.id,
                          ),
                        returnLabel: "Map",
                      }}
                    >
                      {selected.kind === "warning"
                        ? "View alert"
                        : "View details"}
                    </Link>
                  ) : null}
                </div>
              ) : (
                <p role="status">
                  {error
                    ? "Map information could not load."
                    : !data
                      ? "Loading map information…"
                      : "This item is no longer available."}
                </p>
              )}
            </div>
          </section>
        )}
    </div>
  );
}
