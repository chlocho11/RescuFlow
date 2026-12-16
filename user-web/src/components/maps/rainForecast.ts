// Logic and data helpers for rain Forecast.
/** Open-Meteo ECMWF spatial precipitation, adapted to Google Maps.
 * The pinned external GPL-2.0 renderer remains an experimental dependency.
 * Fetch only on activation/view/hour changes; no ingestion or background schedule.
 */
export type RainForecastState = {
  status: "loading" | "ready" | "error";
  times: string[];
  index: number;
  playing: boolean;
  loadingTiles: boolean;
  runAt?: string;
  updatedAt?: string;
  stale?: boolean;
  reading?: { lat: number; lng: number; value: number | null };
  error?: string;
  legend?: { value: number; color: string }[];
};
export type RainForecastController = {
  setHour(index: number): void;
  setPlaying(playing: boolean): void;
  retry(): void;
  destroy(): void;
};
export type SpatialRainModule = {
  omProtocol(
    request: { url: string; type: string },
    controller: AbortController,
    settings?: object,
  ): Promise<{ data: ImageBitmap }>;
  defaultOmProtocolSettings: object;
  updateCurrentBounds(bounds: number[]): void;
  getValueFromLatLong(
    lat: number,
    lon: number,
    url: string,
    zoom: number,
  ): Promise<{ value: number }>;
  getColorScale?: (name: string, dark: boolean) => unknown;
  getColor?: (scale: unknown, value: number, blend: boolean) => number[];
};
type Dependencies = {
  loadSpatial?: () => Promise<SpatialRainModule>;
  fetch?: typeof fetch;
  now?: () => number;
};
type ForecastMetadata = {
  times: string[];
  runAt: string;
  updatedAt: string;
  stale: boolean;
};
const hourMs = 3_600_000;
const base = "https://openmeteo.s3.amazonaws.com/data_spatial/ecmwf_ifs/";
const moduleUrl =
  "https://unpkg.com/@openmeteo/weather-map-layer@0.3.2/dist/index.mjs";
let modulePromise: Promise<SpatialRainModule> | undefined;
// Handles load Spatial for this feature.
function loadSpatial() {
  modulePromise ??= import(/* @vite-ignore */ moduleUrl).catch((error) => {
    modulePromise = undefined;
    throw error;
  }) as Promise<SpatialRainModule>;
  return modulePromise;
}
// Handles until Abort for this feature.
function untilAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    // Handles abort for this feature.
    const abort = () => reject(new Error("Forecast request was cancelled."));
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    promise
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", abort));
  });
}
// Handles instant for this feature.
function instant(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?Z$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    throw new Error("Invalid forecast timestamp.");
  // Spatial valid_times use HH:mmZ, while run/update metadata includes seconds.
  const withSeconds = value.length === 17 ? value.replace("Z", ":00Z") : value;
  const canonical = new Date(withSeconds).toISOString();
  if (canonical.slice(0, 19) !== withSeconds.slice(0, 19))
    throw new Error("Invalid forecast date.");
  return canonical;
}
// Handles select Rain Forecast Metadata for this feature.
export function selectRainForecastMetadata(
  payload: unknown,
  now: number,
): ForecastMetadata {
  if (!payload || typeof payload !== "object")
    throw new Error("Forecast metadata is unavailable.");
  const source = payload as Record<string, unknown>;
  if (
    source.completed !== true ||
    !Array.isArray(source.variables) ||
    !source.variables.includes("precipitation") ||
    !Array.isArray(source.valid_times)
  )
    throw new Error("Completed rainfall forecast is unavailable.");
  const runAt = instant(source.reference_time),
    updatedAt = instant(source.last_modified_time);
  if (
    Date.parse(runAt) > now ||
    Date.parse(updatedAt) > now ||
    Date.parse(updatedAt) < Date.parse(runAt) ||
    Date.parse(runAt) % hourMs !== 0
  )
    throw new Error("Forecast source timestamps are invalid.");
  const valid = [...new Set(source.valid_times.map(instant))].sort();
  const timestamps = new Set(valid.map((time) => Date.parse(time)));
  const times = valid.filter((time) => Date.parse(time) > now).slice(0, 12);
  if (
    times.length !== 12 ||
    times.some(
      (time, index) =>
        Date.parse(time) % hourMs !== 0 ||
        !timestamps.has(Date.parse(time) - hourMs) ||
        (index > 0 &&
          Date.parse(time) - Date.parse(times[index - 1]) !== hourMs),
    )
  )
    throw new Error("Twelve upcoming hourly forecasts are unavailable.");
  return {
    times,
    runAt,
    updatedAt,
    stale: now - Date.parse(updatedAt) >= 12 * hourMs,
  };
}

// Handles create Rain Forecast for this feature.
export function createRainForecast(
  map: google.maps.Map,
  onState: (state: RainForecastState) => void,
  dependencies: Dependencies = {},
): RainForecastController {
  let state: RainForecastState = {
    status: "loading",
    times: [],
    index: 0,
    playing: false,
    loadingTiles: false,
  };
  let spatial: SpatialRainModule | undefined, settings: object | undefined;
  let layer: google.maps.MapType | undefined,
    disposed = false,
    attempt = 0,
    generation = 0,
    viewKey = "",
    currentUrl = "";
  let timer: ReturnType<typeof setInterval> | undefined;
  let startup: AbortController | undefined;
  let selected: google.maps.LatLngLiteral | undefined;
  let selectionVersion = 0;
  const now = dependencies.now ?? Date.now;
  const controllers = new Map<AbortController, ReturnType<typeof setTimeout>>();
  const tileControllers = new WeakMap<Element, AbortController>();
  const listeners: google.maps.MapsEventListener[] = [];
  // Handles publish for this feature.
  function publish(change: Partial<RainForecastState>) {
    if (disposed) return;
    state = { ...state, ...change };
    onState({
      ...state,
      times: [...state.times],
      reading: state.reading ? { ...state.reading } : undefined,
    });
  }
  // Handles pause for this feature.
  function pause() {
    clearInterval(timer);
    timer = undefined;
    if (state.playing) publish({ playing: false });
  }
  // Handles remove Layer for this feature.
  function removeLayer() {
    generation++;
    controllers.forEach((timeout, controller) => {
      clearTimeout(timeout);
      controller.abort();
    });
    controllers.clear();
    if (layer) {
      const index = map.overlayMapTypes.getArray().indexOf(layer);
      if (index >= 0) map.overlayMapTypes.removeAt(index);
      layer = undefined;
    }
  }
  // Handles fail for this feature.
  function fail(message: string) {
    pause();
    publish({ status: "error", loadingTiles: false, error: message });
  }
  // Handles bounds for this feature.
  function bounds() {
    const visible = map.getBounds();
    if (!visible) return undefined;
    const sw = visible.getSouthWest(),
      ne = visible.getNorthEast();
    const values = [
      sw.lng() - 2,
      Math.max(-85, sw.lat() - 2),
      ne.lng() + 2,
      Math.min(85, ne.lat() + 2),
    ];
    if (
      !values.every(Number.isFinite) ||
      values[2] <= values[0] ||
      values[2] - values[0] > 90 ||
      values[3] <= values[1]
    )
      throw new Error("Zoom in to load this forecast area.");
    return values;
  }
  // Handles url For Frame for this feature.
  function urlForFrame() {
    const run = state.runAt!,
      time = state.times[state.index];
    return `om://${base}${run.slice(0, 10).replaceAll("-", "/")}/${run.slice(11, 13)}00Z/${time.slice(0, 10)}T${time.slice(11, 13)}00.om?variable=precipitation&delta_time_hours=1&interpolation=linear&color_blend=true&tile_size=256`;
  }
  // Handles inspect for this feature.
  async function inspect() {
    if (!spatial || !selected || !currentUrl || disposed) return;
    const point = { ...selected },
      currentGeneration = generation,
      version = ++selectionVersion;
    try {
      const result = await spatial.getValueFromLatLong(
        point.lat,
        point.lng,
        currentUrl,
        map.getZoom() ?? 4,
      );
      if (
        disposed ||
        currentGeneration !== generation ||
        version !== selectionVersion
      )
        return;
      publish({
        reading: {
          ...point,
          value:
            Number.isFinite(result.value) && result.value >= 0
              ? result.value
              : null,
        },
      });
    } catch {
      if (
        !disposed &&
        currentGeneration === generation &&
        version === selectionVersion
      )
        publish({ reading: { ...point, value: null } });
    }
  }
  // Handles draw for this feature.
  function draw() {
    if (disposed || !spatial || !state.times.length) return;
    let padded: number[] | undefined;
    try {
      padded = bounds();
    } catch (error) {
      removeLayer();
      fail(
        error instanceof Error
          ? error.message
          : "Forecast area is unavailable.",
      );
      return;
    }
    if (!padded) return;
    removeLayer();
    spatial.updateCurrentBounds(padded);
    viewKey = padded.map((value) => value.toFixed(5)).join(",");
    currentUrl = urlForFrame();
    const generationAtDraw = generation,
      frameUrl = currentUrl,
      renderer = spatial;
    publish({
      status: "ready",
      error: undefined,
      reading: undefined,
      loadingTiles: true,
    });
    let completed = 0;
    layer = {
      alt: "Open-Meteo rain forecast",
      name: "Rain forecast",
      projection: null,
      radius: 6378137,
      tileSize: new google.maps.Size(256, 256),
      minZoom: 4,
      maxZoom: 10,
      getTile(point, zoom, ownerDocument) {
        const canvas = ownerDocument.createElement("canvas");
        canvas.width = canvas.height = 256;
        canvas.style.opacity = "0.72";
        const n = 2 ** zoom;
        if (
          disposed ||
          generationAtDraw !== generation ||
          point.y < 0 ||
          point.y >= n
        )
          return canvas;
        const controller = new AbortController();
        const timeout = setTimeout(() => {
          controller.abort();
          if (!disposed && generationAtDraw === generation)
            fail("Rain forecast tiles timed out. Try again.");
        }, 30_000);
        controllers.set(controller, timeout);
        tileControllers.set(canvas, controller);
        void renderer
          .omProtocol(
            {
              url: `${frameUrl}/${zoom}/${((point.x % n) + n) % n}/${point.y}`,
              type: "image",
            },
            controller,
            settings,
          )
          .then((result) => {
            try {
              if (
                disposed ||
                controller.signal.aborted ||
                generationAtDraw !== generation
              )
                return;
              const context = canvas.getContext("2d");
              if (!context)
                throw new Error("Rain forecast rendering is unavailable.");
              context.drawImage(result.data, 0, 0, 256, 256);
              completed++;
            } finally {
              result.data?.close?.();
            }
          })
          .catch(() => {
            if (
              !disposed &&
              !controller.signal.aborted &&
              generationAtDraw === generation
            )
              fail("Some rain forecast tiles could not load. Try again.");
          })
          .finally(() => {
            clearTimeout(timeout);
            controllers.delete(controller);
            if (
              !disposed &&
              generationAtDraw === generation &&
              !controllers.size
            ) {
              publish({ loadingTiles: false });
              if (completed) void inspect();
            }
          });
        return canvas;
      },
      releaseTile(tile) {
        if (!tile) return;
        const controller = tileControllers.get(tile);
        if (controller) {
          clearTimeout(controllers.get(controller));
          controllers.delete(controller);
          controller.abort();
          tileControllers.delete(tile);
        }
      },
    };
    map.overlayMapTypes.push(layer);
  }
  // Handles refresh Viewport for this feature.
  function refreshViewport() {
    if (!state.times.length || !spatial || disposed) return;
    try {
      const padded = bounds();
      if (!padded) return;
      if (!layer) {
        draw();
        return;
      }
      const nextKey = padded.map((value) => value.toFixed(5)).join(",");
      if (nextKey !== viewKey) {
        spatial.updateCurrentBounds(padded);
        viewKey = nextKey;
      }
    } catch (error) {
      removeLayer();
      fail(
        error instanceof Error
          ? error.message
          : "Forecast area is unavailable.",
      );
    }
  }
  // Handles start for this feature.
  async function start() {
    const version = ++attempt;
    startup?.abort();
    startup = new AbortController();
    pause();
    removeLayer();
    viewKey = "";
    selected = undefined;
    publish({
      status: "loading",
      times: [],
      index: 0,
      reading: undefined,
      error: undefined,
      loadingTiles: false,
      stale: undefined,
    });
    const signal = AbortSignal.any([
      startup.signal,
      AbortSignal.timeout(30_000),
    ]);
    try {
      const [module, response] = await Promise.all([
        untilAbort((dependencies.loadSpatial ?? loadSpatial)(), signal),
        (dependencies.fetch ?? fetch)(`${base}latest.json`, { signal }),
      ]);
      if (disposed || version !== attempt || signal.aborted) return;
      if (!response.ok)
        throw new Error("Rain forecast source could not be reached.");
      const forecast = selectRainForecastMetadata(await response.json(), now());
      if (disposed || version !== attempt || signal.aborted) return;
      spatial = module;
      settings = {
        ...module.defaultOmProtocolSettings,
        clippingOptions: undefined,
      };
      const scale = module.getColorScale?.("precipitation", false);
      const legend =
        scale && module.getColor
          ? [0.1, 1, 3, 10].map((value) => ({
              value,
              color: `rgb(${module.getColor!(scale, value, true).slice(0, 3).join(",")})`,
            }))
          : undefined;
      publish({ ...forecast, legend, status: "ready", index: 0 });
      draw();
    } catch {
      if (!disposed && version === attempt && !startup.signal.aborted)
        fail("Rain forecast is unavailable. Try again.");
    }
  }
  listeners.push(map.addListener("idle", refreshViewport));
  listeners.push(
    map.addListener("click", (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        selected = event.latLng.toJSON();
        void inspect();
      }
    }),
  );
  void start();
  return {
    setHour(index) {
      if (
        disposed ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= state.times.length
      )
        return;
      pause();
      if (index === state.index) return;
      publish({ index, reading: undefined });
      draw();
    },
    setPlaying(playing) {
      if (disposed || playing === state.playing) return;
      if (!playing) {
        pause();
        return;
      }
      if (state.status !== "ready" || state.times.length < 2) return;
      publish({ playing: true });
      timer = setInterval(() => {
        if (!controllers.size && !state.loadingTiles) {
          publish({
            index: (state.index + 1) % state.times.length,
            reading: undefined,
          });
          draw();
        }
      }, 4000);
    },
    retry() {
      if (!disposed) void start();
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      attempt++;
      clearInterval(timer);
      startup?.abort();
      removeLayer();
      listeners.forEach((listener) => listener.remove());
    },
  };
}
