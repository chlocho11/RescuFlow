// Logic and data helpers for rain Spatial Preview.
// Isolated feasibility spike: no app routes, persisted records or scheduled fetching.
import { importLibrary } from "@googlemaps/js-api-loader";
import { configureMaps } from "../components/maps/mapsLoader";
import "./rainForecastPreview.css";

type Spatial = {
  omProtocol: (
    request: { url: string; type: string },
    controller: AbortController,
    settings?: object,
  ) => Promise<{ data: ImageBitmap }>;
  defaultOmProtocolSettings: object;
  updateCurrentBounds: (bounds: number[]) => void;
  getValueFromLatLong: (
    lat: number,
    lon: number,
    url: string,
    zoom: number,
  ) => Promise<{ value: number }>;
};
type Metadata = {
  reference_time: string;
  last_modified_time: string;
  valid_times: string[];
  variables: string[];
  completed: boolean;
};
document.querySelector("#preview")!.innerHTML =
  `<main><header><span>SPATIAL DATA · ISOLATED PREVIEW</span><h1>Malaysia rain forecast</h1><p>Peninsular Malaysia · Sabah · Sarawak</p></header><div id="map" aria-label="Malaysia rain forecast map"></div><section><div class="heading"><h2 id="time">Initialising…</h2><button id="play" disabled>▶ Play</button></div><input id="hour" type="range" min="0" max="11" value="0" disabled aria-label="Forecast hour"><div class="ends"><span id="start">—</span><span id="end">—</span></div><p id="reading" aria-live="polite">Tap the map to inspect rainfall.</p><div class="legend" id="legend">Loading spatial colour scale…</div><p id="status" role="status">Loading renderer…</p><p id="run" class="note"></p><p id="usage" class="note">Spatial requests: 0 · downloaded: 0 MB</p><p class="note">Real ECMWF IFS spatial forecast from Open-Meteo. Smooth interpolation changes appearance, not model accuracy (~9 km). Rainfall rate in mm/h; not rain probability, radar or a flood warning. Coverage includes surrounding seas and neighbouring countries.</p><p class="note">Manual preview · no automatic refresh · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo / ECMWF</a> · experimental <a href="https://github.com/open-meteo/weather-map-layer" target="_blank" rel="noreferrer">GPL-2.0 renderer</a></p></section></main>`;
const el = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const slider = el<HTMLInputElement>("hour");
const play = el<HTMLButtonElement>("play");
const status = el("status");
const base = "https://openmeteo.s3.amazonaws.com/data_spatial/ecmwf_ifs/";
let requests = 0,
  bytes = 0,
  failures = 0,
  rendered = 0,
  generation = 0;
const originalFetch = window.fetch.bind(window);
// Count actual spatial response bodies, including ranged file reads. No keys or locations logged.
window.fetch = async (...args: Parameters<typeof fetch>) => {
  const url = String(args[0] instanceof Request ? args[0].url : args[0]);
  if (!url.startsWith(base)) return originalFetch(...args);
  requests++;
  updateUsage();
  const response = await originalFetch(...args);
  if (!response.ok) failures++;
  void response
    .clone()
    .arrayBuffer()
    .then((body) => {
      bytes += body.byteLength;
      updateUsage();
    })
    .catch(() => {
      /* A cancelled frame can interrupt body measurement. */
    });
  return response;
};
// Handles update Usage for this feature.
function updateUsage() {
  el("usage").textContent =
    `Spatial HTTP requests: ${requests} · response bodies: ${(bytes / 1048576).toFixed(2)} MB · rendered tiles: ${rendered} · failed requests/tiles: ${failures}. Includes this session’s frames; excludes Maps and renderer assets.`;
}
let map: google.maps.Map, spatial: Spatial, metadata: Metadata;
let renderSettings: object;
let times: string[] = [],
  url = "",
  timer: ReturnType<typeof setInterval> | undefined;
let selected: google.maps.LatLngLiteral | undefined;
const controllers = new Set<AbortController>();
// Handles format for this feature.
const format = (value: string) =>
  new Intl.DateTimeFormat("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
// Handles stop for this feature.
function stop() {
  clearInterval(timer);
  timer = undefined;
  play.textContent = "▶ Play";
}
// Handles file Url for this feature.
function fileUrl(time: string) {
  const run = metadata.reference_time;
  return `om://${base}${run.slice(0, 10).replaceAll("-", "/")}/${run.slice(11, 13)}00Z/${time.slice(0, 10)}T${time.slice(11, 13)}00.om?variable=precipitation&delta_time_hours=1&interpolation=linear&color_blend=true&tile_size=256`;
}
// Handles inspect for this feature.
async function inspect() {
  if (!selected) return;
  const requested = generation;
  try {
    const result = await spatial.getValueFromLatLong(
      selected.lat,
      selected.lng,
      url,
      map.getZoom() ?? 5,
    );
    if (requested !== generation) return;
    el("reading").textContent =
      Number.isFinite(result.value) && result.value >= 0
        ? `${result.value.toFixed(2)} mm/h · ${selected.lat.toFixed(3)}, ${selected.lng.toFixed(3)} · hour ending ${format(times[Number(slider.value)])} MYT`
        : "Rainfall unavailable at this point.";
  } catch {
    el("reading").textContent =
      "Rainfall unavailable here. Wait for this frame to finish loading.";
  }
}
// Handles frame for this feature.
function frame() {
  generation++;
  controllers.forEach((controller) => controller.abort());
  controllers.clear();
  map.overlayMapTypes.clear();
  const current = generation;
  url = fileUrl(times[Number(slider.value)]);
  el("time").textContent = `${format(times[Number(slider.value)])} MYT`;
  el("reading").textContent = "Tap the map to inspect rainfall in this hour.";
  status.textContent = "Rendering spatial rain tiles…";
  const layer: google.maps.MapType = {
    alt: "Open-Meteo rain forecast",
    name: "Rain forecast",
    projection: null,
    radius: 6378137,
    tileSize: new google.maps.Size(256, 256),
    minZoom: 3,
    maxZoom: 10,
    getTile(point, zoom, document) {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      canvas.style.opacity = "0.72";
      const n = 2 ** zoom,
        x = ((point.x % n) + n) % n;
      const controller = new AbortController();
      controllers.add(controller);
      void spatial
        .omProtocol(
          { url: `${url}/${zoom}/${x}/${point.y}`, type: "image" },
          controller,
          renderSettings,
        )
        .then((result) => {
          if (controller.signal.aborted || current !== generation) {
            result.data?.close?.();
            return;
          }
          canvas.getContext("2d")!.drawImage(result.data, 0, 0, 256, 256);
          result.data.close();
          rendered++;
          updateUsage();
          status.textContent =
            "Spatial rain tiles available. Pan, zoom or tap to inspect.";
          void inspect();
        })
        .catch((error) => {
          if (controller.signal.aborted || current !== generation) return;
          failures++;
          updateUsage();
          status.textContent = `Spatial tile unavailable: ${error instanceof Error ? error.message : "render failed"}. No synthetic data substituted.`;
        })
        .finally(() => controllers.delete(controller));
      return canvas;
    },
    releaseTile() {
      /* In-flight reads are cancelled together on frame changes. */
    },
  };
  map.overlayMapTypes.push(layer);
}
slider.oninput = () => {
  stop();
  frame();
};
play.onclick = () => {
  if (timer) {
    stop();
    return;
  }
  play.textContent = "Ⅱ Pause";
  timer = setInterval(() => {
    if (controllers.size > 0) return;
    slider.value = String((Number(slider.value) + 1) % times.length);
    frame();
  }, 4000);
};
// Handles start for this feature.
async function start() {
  try {
    const moduleUrl =
      "https://unpkg.com/@openmeteo/weather-map-layer@0.3.2/dist/index.mjs";
    spatial = (await import(/* @vite-ignore */ moduleUrl)) as Spatial;
    renderSettings = {
      ...spatial.defaultOmProtocolSettings,
      clippingOptions: undefined,
    };
    configureMaps();
    const { Map } = await importLibrary("maps");
    map = new Map(el("map"), {
      center: { lat: 4, lng: 109 },
      zoom: 4,
      minZoom: 4,
      maxZoom: 10,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      gestureHandling: "greedy",
    });
    const response = await fetch(`${base}latest.json`, {
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`Metadata HTTP ${response.status}`);
    metadata = (await response.json()) as Metadata;
    if (!metadata.completed || !metadata.variables.includes("precipitation"))
      throw new Error("Completed precipitation run unavailable");
    const now = Date.now();
    const sorted = metadata.valid_times
      .filter((time) => Date.parse(time) > now)
      .sort();
    times = sorted
      .filter((time) =>
        metadata.valid_times.some(
          (previous) => Date.parse(previous) === Date.parse(time) - 3600000,
        ),
      )
      .slice(0, 12);
    if (
      times.length < 2 ||
      times.some(
        (time, i) =>
          i > 0 && Date.parse(time) - Date.parse(times[i - 1]) !== 3600000,
      )
    )
      throw new Error("Upcoming hourly frames unavailable");
    el("run").textContent =
      `Model run: ${format(metadata.reference_time)} MYT · source updated: ${format(metadata.last_modified_time)} MYT · ${times.length} hourly frames`;
    el("start").textContent = format(times[0]);
    el("end").textContent = format(times.at(-1)!);
    // Use the renderer's own colour scale, not an unrelated handmade legend.
    type Scale = { unit: string; breakpoints?: number[]; colors: number[][] };
    const module = spatial as Spatial & {
      getColorScale: (name: string, dark: boolean) => Scale;
      getColor: (scale: Scale, value: number, blend: boolean) => number[];
    };
    const scale = module.getColorScale("precipitation", false);
    el("legend").replaceChildren(
      document.createTextNode(`Rainfall ${scale.unit} `),
    );
    [0.1, 1, 3, 10].forEach((value) => {
      const colour = module.getColor(scale, value, true);
      const chip = document.createElement("i");
      chip.style.background = `rgb(${colour.slice(0, 3).join(",")})`;
      el("legend").append(chip, document.createTextNode(String(value)));
    });
    slider.max = String(times.length - 1);
    slider.disabled = false;
    play.disabled = false;
    map.addListener("click", (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        selected = event.latLng.toJSON();
        void inspect();
      }
    });
    // Read beyond the viewport rather than cropping rain at an artificial country rectangle.
    // Rebuild only after camera movement settles; never request the entire global field.
    let viewportKey = "";
    map.addListener("idle", () => {
      const bounds = map.getBounds();
      if (!bounds) return;
      const southWest = bounds.getSouthWest(),
        northEast = bounds.getNorthEast();
      const paddedBounds = [
        southWest.lng() - 2,
        Math.max(-85, southWest.lat() - 2),
        northEast.lng() + 2,
        Math.min(85, northEast.lat() + 2),
      ];
      const key = paddedBounds.map((value) => value.toFixed(5)).join(",");
      if (key === viewportKey) return;
      viewportKey = key;
      spatial.updateCurrentBounds(paddedBounds);
      frame();
    });
    map.fitBounds({ west: 99.5, south: 0.8, east: 119.5, north: 7.5 }, 16);
    status.textContent = "Preparing the visible forecast area…";
  } catch (error) {
    status.textContent = `Spatial preview unavailable: ${error instanceof Error ? error.message : "initialisation failed"}.`;
  }
}
void start();
