// UI component for Google Basemap.
/// <reference types="google.maps" />
import {
  Component,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { importLibrary } from "@googlemaps/js-api-loader";
import type { MapItem } from "../../../../dev-mocks/awareness";
import {
  classifyRainfall,
  classifyWaterLevel,
  type CitizenMapRecord,
} from "./citizenMapData";

import { configureMaps, listenForMapAuthFailure } from "./mapsLoader";
import { radarTileUrl, radarZoom, type RadarFrame } from "./rainViewer";
import {
  createRainForecast,
  type RainForecastController,
  type RainForecastState,
} from "./rainForecast";
import type { FlashFloodZone } from "./flashFloodForecast";
const unavailable =
  "Google Maps could not load. Map layers and available records can still be opened from the list.";

class BasemapBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <MapStatus message={unavailable} onRetry={this.props.onRetry} />
    ) : (
      this.props.children
    );
  }
}

// Handles Map Status for this feature.

function MapStatus({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rf-google-map-status">
      <span role="status">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Retry map
        </button>
      )}
    </div>
  );
}

// Handles Google Basemap for this feature.
export function GoogleBasemap(
  props: Omit<ComponentProps<typeof GoogleBasemapCanvas>, "onRetry">,
) {
  const [attempt, setAttempt] = useState(0);
  // Handles retry for this feature.
  const retry = () => setAttempt((value) => value + 1);
  return (
    <BasemapBoundary key={attempt} onRetry={retry}>
      <GoogleBasemapCanvas {...props} onRetry={retry} />
    </BasemapBoundary>
  );
}

// Handles Google Basemap Canvas for this feature.

function GoogleBasemapCanvas({
  items,
  onSelect,
  zoom,
  center,
  route,
  routeKey,
  fitRoute = true,
  publicMarkers = false,
  fitItems = false,
  activeStationId,
  onPickPosition,
  onDragPosition,
  gestureHandling = "greedy",
  zoomControl = false,
  mapLabel = "Google map of Selangor",
  radarMode,
  radarFrame,
  onViewportCenter,
  onRetry,
  forecastMode,
  onForecastState,
  forecastControllerRef,
  onForecastZoom,
  flashFloodZones,
  onFlashFloodSelect,
  overviewBounds,
  onOverviewZoom,
  warningDistrictPolygons,
}: {
  items: (MapItem & {
    sample?: boolean;
    caseStatus?:
      | "approved"
      | "assigned"
      | "en_route"
      | "assistance_in_progress";
    ownAssignment?: boolean;
    waterLevel?: CitizenMapRecord["waterLevel"];
    rainfall?: CitizenMapRecord["rainfall"];
    shelter?: CitizenMapRecord["shelter"];
    liveMarker?: "citizen" | "volunteer" | "pickup";
    stale?: boolean;
  })[];
  onSelect: (id: string) => void;
  zoom: number;
  route?: string;
  routeKey?: string;
  fitRoute?: boolean;
  zoomControl?: boolean;
  center?: google.maps.LatLngLiteral;
  publicMarkers?: boolean;
  fitItems?: boolean;
  activeStationId?: string | null;
  onPickPosition?: (point: google.maps.LatLngLiteral) => void;
  mapLabel?: string;
  onDragPosition?: (point: google.maps.LatLngLiteral) => void;
  gestureHandling?: google.maps.MapOptions["gestureHandling"];
  radarMode?: boolean;
  radarFrame?: RadarFrame;
  onViewportCenter?: (point: google.maps.LatLngLiteral) => void;
  onRetry: () => void;
  forecastMode?: boolean;
  onForecastState?: (state: RainForecastState) => void;
  forecastControllerRef?: RefObject<RainForecastController | null>;
  onForecastZoom?: (zoom: number) => void;
  flashFloodZones?: FlashFloodZone[];
  onFlashFloodSelect?: (id: string) => void;
  overviewBounds?: google.maps.LatLngBoundsLiteral;
  onOverviewZoom?: (zoom: number) => void;
  warningDistrictPolygons?: google.maps.LatLngLiteral[][][];
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const fittedPositions = useRef("");
  const select = useRef(onSelect);
  const viewport = useRef({ center, zoom });
  const markersOnMap = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const radarActive = useRef(radarMode);
  const forecastStateCallback = useRef(onForecastState);
  useEffect(() => {
    forecastStateCallback.current = onForecastState;
  }, [onForecastState]);
  const [ready, setReady] = useState(false);
  const fittedRoute = useRef<string>(undefined);
  useEffect(() => {
    const currentMap = map.current;
    if (!ready || !currentMap || !warningDistrictPolygons?.length) return;
    const polygons = warningDistrictPolygons.map((paths) => new google.maps.Polygon({ map: currentMap, paths, fillColor: "#1685eb", fillOpacity: 0.2, strokeColor: "#1262b4", strokeOpacity: 0.7, strokeWeight: 1, clickable: false }));
    return () => { polygons.forEach((polygon) => polygon.setMap(null)); };
  }, [ready, warningDistrictPolygons]);
  useEffect(() => {
    if (!ready || !route || !routeKey || !map.current) return;
    const current = map.current;
    let cancelled = false;
    let line: google.maps.Polyline | undefined;
    void importLibrary("geometry")
      .then(({ encoding }) => {
        if (cancelled) return;
        const path = encoding.decodePath(route);
        if (path.length < 2) return;
        line = new google.maps.Polyline({
          map: current,
          path,
          strokeColor: "#155596",
          strokeWeight: 5,
          clickable: false,
        });
        if (!fitRoute) fittedRoute.current = undefined;
        else if (fittedRoute.current !== routeKey) {
          const bounds = new google.maps.LatLngBounds();
          path.forEach((point) => bounds.extend(point));
          current.fitBounds(bounds, 50);
          fittedRoute.current = routeKey;
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      line?.setMap(null);
    };
  }, [ready, route, routeKey, fitRoute]);
  useEffect(() => {
    const currentMap = map.current;
    if (!ready || !currentMap || !flashFloodZones?.length) return;
    const layer = new google.maps.Data({ map: currentMap });
    layer.setStyle((feature) => ({
      fillColor:
        feature.getProperty("likelihood") === "Highly likely"
          ? "#ea5548"
          : "#ffac53",
      fillOpacity: 0.4,
      strokeColor:
        feature.getProperty("likelihood") === "Highly likely"
          ? "#ae3028"
          : "#ac490f",
      strokeWeight: 2,
    }));
    for (const zone of flashFloodZones) {
      layer.add({
        id: zone.id,
        properties: { likelihood: zone.likelihood },
        geometry: new google.maps.Data.MultiPolygon(zone.polygons),
      });
    }
    const listener = layer.addListener(
      "click",
      (event: google.maps.Data.MouseEvent) => {
        const id = event.feature.getId();
        if (typeof id === "string") onFlashFloodSelect?.(id);
      },
    );
    return () => {
      listener.remove();
      layer.setMap(null);
    };
  }, [ready, flashFloodZones, onFlashFloodSelect]);
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  const [status, setStatus] = useState(
    key
      ? "Loading Google Maps…"
      : "Google Maps is not configured. The map item list is still available.",
  );
  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    viewport.current = { center, zoom };
  }, [center, zoom]);
  useEffect(() => {
    radarActive.current = radarMode || forecastMode;
    for (const marker of markersOnMap.current)
      marker.gmpClickable = !radarActive.current;
  }, [radarMode, forecastMode]);
  useEffect(() => {
    if (!key) return;
    let disposed = false;
    let firstTiles: google.maps.MapsEventListener | undefined;
    let retryTimer: number | undefined;
    const timeout = window.setTimeout(() => {
      if (!disposed) setStatus(unavailable);
    }, 20000);
    let failedAuth = false;
    // Handles report Failure for this feature.
    function reportFailure() {
      if (disposed) return;
      setReady(false);
      setStatus(unavailable);
    }
    const stopListening = listenForMapAuthFailure(() => {
      failedAuth = true;
      reportFailure();
    });
    window.addEventListener("offline", reportFailure);
    // Handles load for this feature.
    async function load(retried = false) {
      try {
        configureMaps();
        const { Map } = await importLibrary("maps");
        await importLibrary("marker");
        if (disposed || !host.current) return;
        map.current = new Map(host.current, {
          center: viewport.current.center ?? { lat: 3.05, lng: 101.59 },
          zoom: viewport.current.zoom,
          mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID",
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling,
          zoomControl,
          keyboardShortcuts: true,
        });
        // The SDK may construct a Map even when the tile service has rejected the request.
        firstTiles = google.maps.event.addListenerOnce(
          map.current,
          "tilesloaded",
          () => {
            if (disposed || failedAuth) return;
            window.clearTimeout(timeout);
            setReady(true);
            setStatus("");
          },
        );
      } catch {
        if (disposed) return;
        if (!retried && !map.current) {
          retryTimer = window.setTimeout(() => {
            void load(true);
          }, 1000);
        } else {
          window.clearTimeout(timeout);
          setStatus(unavailable);
        }
      }
    }
    if (navigator.onLine === false) reportFailure();
    else void load();
    return () => {
      disposed = true;
      stopListening();
      window.removeEventListener("offline", reportFailure);
      window.clearTimeout(timeout);
      window.clearTimeout(retryTimer);
      firstTiles?.remove();
      map.current = null;
    };
  }, [key, gestureHandling, zoomControl]);
  useEffect(() => {
    if (!ready || !map.current || !onPickPosition) return;
    const listener = map.current.addListener(
      "click",
      (event: google.maps.MapMouseEvent) => {
        if (event.latLng) onPickPosition(event.latLng.toJSON());
      },
    );
    return () => listener.remove();
  }, [ready, onPickPosition]);
  useEffect(() => {
    if (!ready || !map.current || !onDragPosition) return;
    const current = map.current;
    let dragged = false;
    const start = current.addListener("dragstart", () => {
      dragged = true;
    });
    const end = current.addListener("idle", () => {
      if (!dragged) return;
      dragged = false;
      const center = current.getCenter();
      if (center) onDragPosition(center.toJSON());
    });
    return () => {
      start.remove();
      end.remove();
    };
  }, [ready, onDragPosition]);
  useEffect(() => {
    if (!ready || !map.current) return;
    if (forecastMode) {
      map.current.setOptions({ minZoom: 4, maxZoom: 10 });
    } else if (radarMode !== undefined) {
      const limit = radarMode ? radarZoom : null;
      map.current.setOptions({ minZoom: limit, maxZoom: limit });
    }
    map.current.setZoom(zoom);
  }, [zoom, ready, radarMode, forecastMode, overviewBounds]);
  const centerLat = center?.lat,
    centerLng = center?.lng;
  useEffect(() => {
    if (
      !ready ||
      centerLat === undefined ||
      centerLng === undefined ||
      overviewBounds
    )
      return;
    const point = { lat: centerLat, lng: centerLng };
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
      map.current?.setCenter(point);
    else map.current?.panTo(point);
  }, [centerLat, centerLng, ready, overviewBounds]);
  useEffect(() => {
    const current = map.current;
    if (!ready || !current || !overviewBounds) return;
    const listener = current.addListener("zoom_changed", () => {
      const nextZoom = current.getZoom();
      if (nextZoom !== undefined) onOverviewZoom?.(nextZoom);
    });
    current.fitBounds(overviewBounds, {
      top: 24,
      right: 56,
      bottom: 24,
      left: 72,
    });
    return () => listener.remove();
  }, [ready, overviewBounds, onOverviewZoom]);
  useEffect(() => {
    if (!fitItems || !ready || !map.current || radarMode || forecastMode)
      return;
    const points = items
      .map((item) => item.position)
      .filter(
        (point) => Number.isFinite(point.lat) && Number.isFinite(point.lng),
      );
    const signature = JSON.stringify(
      points.map((point) => [point.lat, point.lng]).sort(),
    );
    if (!points.length) {
      fittedPositions.current = "";
      return;
    }
    if (fittedPositions.current === signature) return;
    fittedPositions.current = signature;
    map.current.setOptions({ maxZoom: 15 });
    map.current.fitBounds(
      {
        north: Math.max(...points.map((point) => point.lat)),
        south: Math.min(...points.map((point) => point.lat)),
        east: Math.max(...points.map((point) => point.lng)),
        west: Math.min(...points.map((point) => point.lng)),
      },
      40,
    );
  }, [fitItems, ready, items, radarMode, forecastMode]);
  useEffect(() => {
    if (!ready || !map.current || !forecastMode || !onForecastZoom) return;
    const current = map.current;
    const listener = current.addListener("zoom_changed", () => {
      const value = current.getZoom();
      if (value !== undefined) onForecastZoom(Math.max(4, Math.min(10, value)));
    });
    return () => listener.remove();
  }, [ready, forecastMode, onForecastZoom]);
  useEffect(() => {
    if (!ready || !map.current || !onViewportCenter) return;
    const current = map.current;
    // Handles report for this feature.
    const report = () => {
      const point = current.getCenter();
      if (point) onViewportCenter(point.toJSON());
    };
    const listener = current.addListener("idle", report);
    report();
    return () => listener.remove();
  }, [ready, onViewportCenter]);
  useEffect(() => {
    if (!ready || !map.current || !forecastMode || radarMode) return;
    const controller = createRainForecast(map.current, (state) =>
      forecastStateCallback.current?.(state),
    );
    if (forecastControllerRef) forecastControllerRef.current = controller;
    return () => {
      controller.destroy();
      if (forecastControllerRef?.current === controller)
        forecastControllerRef.current = null;
    };
  }, [ready, forecastMode, radarMode, forecastControllerRef]);
  useEffect(() => {
    if (!ready || !map.current || !radarFrame) return;
    const layers = map.current.overlayMapTypes;
    const overlay = new google.maps.ImageMapType({
      name: "RainViewer radar",
      tileSize: new google.maps.Size(256, 256),
      opacity: 0.72,
      getTileUrl: (point, level) => radarTileUrl(radarFrame, point, level),
    });
    layers.push(overlay);
    return () => {
      const index = layers.getArray().indexOf(overlay);
      if (index >= 0) layers.removeAt(index);
    };
  }, [ready, radarFrame]);
  useEffect(() => {
    if (!ready || !map.current) return;
    const markers = items.map((item) => {
      const content =
        publicMarkers || item.liveMarker || item.kind === "case"
          ? document.createElement("div")
          : undefined;
      if (content && item.liveMarker) {
        const badge = document.createElement("span");
        badge.className = `admin-location-pin is-${item.liveMarker}`;
        badge.classList.toggle("is-stale", item.stale === true);
        badge.classList.toggle(
          "is-nearby",
          items.some(
            (other) =>
              other.liveMarker &&
              other.liveMarker !== item.liveMarker &&
              Math.abs(other.position.lat - item.position.lat) < 0.00035 &&
              Math.abs(other.position.lng - item.position.lng) < 0.00035,
          ),
        );
        badge.textContent = { volunteer: "V", citizen: "C", pickup: "P" }[
          item.liveMarker
        ];
        content.append(badge);
        content.setAttribute("aria-hidden", "true");
      } else if (content) {
        content.className = `citizen-map-marker ${item.kind}`;
        if (item.kind === "case" && item.caseStatus) {
          content.classList.add(`case-${item.caseStatus}`);
          content.classList.toggle(
            "is-own-assignment",
            item.ownAssignment === true,
          );
        }
        const shapes: Record<string, string> = {
          station: '<path d="M3 8q3-4 6 0t6 0 6 0M3 15q3-4 6 0t6 0 6 0"/>',
          warning: '<path d="m12 3 10 18H2Z"/><path d="M12 9v5m0 3v1"/>',
          shelter: '<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
          rainfall:
            '<path d="M4 13a5 5 0 1 1 10-6 4 4 0 0 1 5 7M7 16l-1 4m6-4-1 4m6-4-1 4"/>',
          forecast:
            '<path d="M4 13a5 5 0 1 1 10-6 4 4 0 0 1 5 7M7 16l-1 4m6-4-1 4m6-4-1 4"/>',
          case: '<path d="M12 4v16M4 12h16"/>',
        };
        content.innerHTML = `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[item.kind] || shapes.case}</svg>`;
        if (item.kind === "case") {
          const urgency = ["High", "Medium", "Low"].includes(item.status)
            ? item.status.toLowerCase()
            : "unassessed";
          content.classList.add(`urgency-${urgency}`);
        }
        if (item.shelter) {
          content.classList.add("citizen-reading-pin", "citizen-shelter-pin");
          content.classList.toggle("is-selected", activeStationId === item.id);
          const label = document.createElement("span");
          label.className = "citizen-water-pin-label";
          label.textContent = item.title;
          content.append(label);
        }
        if (item.waterLevel || item.rainfall) {
          content.classList.add(
            "citizen-reading-pin",
            item.waterLevel ? "citizen-water-pin" : "citizen-rain-pin",
          );
          const rainMm = item.rainfall?.oneHourMm;
          const rainCondition = classifyRainfall(rainMm);
          const water = item.waterLevel;
          const condition = water?.thresholds
            ? classifyWaterLevel(water.levelM, water.thresholds)
            : water?.condition;
          if (condition) content.classList.add(`is-${condition}`);
          if ((item.waterLevel?.levelM ?? rainMm) == null) {
            content.classList.add("has-no-reading");
          } else if (condition === "danger" || rainCondition === "Danger") {
            content.classList.add("is-severe");
          } else if (
            condition === "alert" ||
            condition === "warning" ||
            rainCondition === "Warning"
          ) {
            content.classList.add("is-elevated");
          } else if (rainMm === 0) {
            content.classList.add("is-dry");
          }
          content.classList.toggle("is-selected", activeStationId === item.id);
          const label = document.createElement("span");
          label.className = "citizen-water-pin-label";
          label.textContent = item.waterLevel
            ? item.waterLevel.levelM === null
              ? "Unavailable"
              : `${item.waterLevel.levelM.toFixed(2)} m`
            : rainMm == null
              ? "Unavailable"
              : `${rainMm.toFixed(1)} mm`;
          content.append(label);
        }
      }
      const marker = new google.maps.marker.AdvancedMarkerElement({
        map: map.current,
        position: item.position,
        title: `${item.sample === false ? "" : "Sample: "}${item.title}`,
        content,
        zIndex:
          activeStationId === item.id
            ? 1000
            : item.liveMarker || item.ownAssignment
              ? 900
              : undefined,
        gmpClickable: !radarActive.current,
      });
      // Handles handle Click for this feature.
      const handleClick = () => {
        if (!radarActive.current) select.current(item.id);
      };
      marker.addEventListener("gmp-click", handleClick);
      return { marker, handleClick };
    });
    markersOnMap.current = markers.map(({ marker }) => marker);
    return () => {
      markersOnMap.current = [];
      for (const { marker, handleClick } of markers) {
        marker.removeEventListener("gmp-click", handleClick);
        // Google can detach the map internals before React disposes the marker.
        try {
          marker.map = null;
        } catch {
          marker.remove();
        }
      }
    };
  }, [items, ready, publicMarkers, activeStationId]);
  return (
    <>
      <div ref={host} className="rf-google-map" aria-label={mapLabel} />
      {status && (
        <MapStatus
          message={status}
          onRetry={status === unavailable ? onRetry : undefined}
        />
      )}
    </>
  );
}
