// Tests for rain Forecast.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRainForecast,
  selectRainForecastMetadata,
  type RainForecastState,
  type SpatialRainModule,
} from "./rainForecast";

const now = Date.parse("2026-11-21T05:30:00Z");
const hour = 3_600_000;
// Handles metadata for this feature.
const metadata = () => ({
  completed: true,
  reference_time: "2026-11-21T00:00:00Z",
  last_modified_time: "2026-11-21T05:00:00Z",
  variables: ["precipitation"],
  valid_times: Array.from({ length: 25 }, (_, i) =>
    new Date(now - 30 * 60_000 + i * hour).toISOString(),
  ),
});
// Handles flush for this feature.
async function flush() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}
// Handles setup for this feature.
function setup(
  overrides: {
    response?: Response | Promise<Response>;
    load?: () => Promise<SpatialRainModule>;
  } = {},
) {
  const callbacks = new Map<
    string,
    (event?: google.maps.MapMouseEvent) => void
  >();
  const layers: google.maps.MapType[] = [];
  const foreign = {} as google.maps.MapType;
  layers.push(foreign);
  const map = {
    getZoom: () => 5,
    getBounds: () => ({
      getSouthWest: () => ({ lat: () => 1, lng: () => 99 }),
      getNorthEast: () => ({ lat: () => 8, lng: () => 120 }),
    }),
    addListener: vi.fn(
      (name: string, callback: (event?: google.maps.MapMouseEvent) => void) => {
        callbacks.set(name, callback);
        return { remove: vi.fn(() => callbacks.delete(name)) };
      },
    ),
    overlayMapTypes: {
      push: (value: google.maps.MapType) => layers.push(value),
      getArray: () => layers,
      removeAt: (index: number) => layers.splice(index, 1),
    },
  } as unknown as google.maps.Map;
  const spatial: SpatialRainModule = {
    defaultOmProtocolSettings: {},
    updateCurrentBounds: vi.fn(),
    omProtocol: vi.fn(async () => ({
      data: { close: vi.fn() } as unknown as ImageBitmap,
    })),
    getValueFromLatLong: vi.fn(async () => ({ value: 0 })),
  };
  const states: RainForecastState[] = [];
  const fetcher = vi.fn(
    async () => overrides.response ?? Response.json(metadata()),
  );
  const controller = createRainForecast(map, (state) => states.push(state), {
    loadSpatial: overrides.load ?? (async () => spatial),
    fetch: fetcher,
    now: () => now,
  });
  return {
    map,
    layers,
    foreign,
    callbacks,
    spatial,
    states,
    fetcher,
    controller,
    latest: () => states.at(-1)!,
  };
}
beforeEach(() => {
  vi.stubGlobal("google", { maps: { Size: class {} } });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("rain forecast metadata", () => {
  it("selects exactly 12 upcoming hourly periods, canonical UTC instants for MYT display", () => {
    const result = selectRainForecastMetadata(metadata(), now);
    expect(result.times).toHaveLength(12);
    expect(result.times[0]).toBe("2026-11-21T06:00:00.000Z");
    expect(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kuala_Lumpur",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(result.times[0])),
    ).toBe("14:00");
  });
  it("accepts the official minute-precision valid_times and canonicalises them to UTC", () => {
    const value = metadata();
    value.valid_times = value.valid_times.map((time) =>
      time.replace(":00.000Z", "Z"),
    );
    const result = selectRainForecastMetadata(value, now);
    expect(result.times).toHaveLength(12);
    expect(result.times[0]).toBe("2026-11-21T06:00:00.000Z");
  });
  it.each(["incomplete", "future", "missing-variable", "gap", "invalid-date"])(
    "rejects %s metadata instead of substituting rainfall",
    (kind) => {
      const value = metadata();
      if (kind === "incomplete") value.completed = false;
      if (kind === "future") value.reference_time = "2026-11-22T00:00:00Z";
      if (kind === "missing-variable") value.variables = ["temperature_2m"];
      if (kind === "gap") value.valid_times.splice(3, 1);
      if (kind === "invalid-date") value.last_modified_time = "not-a-date";
      expect(() => selectRainForecastMetadata(value, now)).toThrow();
    },
  );
  it("marks a source older than 12 hours stale", () => {
    expect(
      selectRainForecastMetadata(
        {
          ...metadata(),
          reference_time: "2026-11-20T00:00:00Z",
          last_modified_time: "2026-11-20T01:00:00Z",
        },
        now,
      ).stale,
    ).toBe(true);
  });
  it("does not silently skip a missing immediately upcoming hour", () => {
    const value = metadata();
    value.valid_times.splice(1, 1);
    expect(() => selectRainForecastMetadata(value, now)).toThrow();
  });
  it("rejects half-hour valid times rather than labelling a different hourly file", () => {
    const value = metadata();
    value.valid_times = value.valid_times.map((time) =>
      new Date(Date.parse(time) + 30 * 60_000).toISOString(),
    );
    expect(() => selectRainForecastMetadata(value, now)).toThrow();
  });
});

describe("spatial forecast lifecycle", () => {
  it("pads the viewport, avoids country clipping and leaves foreign overlays intact", async () => {
    const test = setup();
    await flush();
    expect(test.spatial.updateCurrentBounds).toHaveBeenCalledWith([
      97, -1, 122, 10,
    ]);
    expect(test.layers).toHaveLength(2);
    const oldLayer = test.layers[1];
    test.controller.setHour(1);
    expect(test.layers).toHaveLength(2);
    expect(test.layers[0]).toBe(test.foreign);
    expect(test.layers[1]).not.toBe(oldLayer);
    test.controller.destroy();
    expect(test.layers).toEqual([test.foreign]);
    expect(test.callbacks.size).toBe(0);
  });
  it("ignores identical idle events and identical hour choices", async () => {
    const test = setup();
    await flush();
    const layer = test.layers[1];
    test.callbacks.get("idle")?.();
    test.controller.setHour(0);
    expect(test.layers[1]).toBe(layer);
    test.controller.destroy();
  });
  it("pauses autoplay when manually seeking, including the current hour", async () => {
    vi.useFakeTimers();
    const test = setup();
    await flush();
    const layer = test.layers[1];
    test.controller.setPlaying(true);
    expect(test.latest().playing).toBe(true);
    test.controller.setHour(0);
    expect(test.latest().playing).toBe(false);
    expect(test.layers[1]).toBe(layer);
    test.controller.setPlaying(true);
    test.controller.setHour(1);
    expect(test.latest()).toMatchObject({ index: 1, playing: false });
    test.controller.destroy();
  });
  it("shows fetch failure, then supports explicit retry", async () => {
    const test = setup({ response: new Response(null, { status: 503 }) });
    await flush();
    expect(test.latest().status).toBe("error");
    expect(test.layers).toEqual([test.foreign]);
    test.fetcher.mockResolvedValue(Response.json(metadata()));
    test.controller.retry();
    await flush();
    expect(test.latest().status).toBe("ready");
    test.controller.destroy();
  });
  it("does not install overlays or publish after disposal during module loading", async () => {
    let resolve!: (value: SpatialRainModule) => void;
    const test = setup({
      load: () =>
        new Promise((done) => {
          resolve = done;
        }),
    });
    const count = test.states.length;
    test.controller.destroy();
    resolve(test.spatial);
    await flush();
    expect(test.layers).toEqual([test.foreign]);
    expect(test.states).toHaveLength(count);
  });
  it("ignores a late metadata response after the layer is disabled", async () => {
    let resolve!: (response: Response) => void;
    const test = setup({
      response: new Promise((done) => {
        resolve = done;
      }),
    });
    const count = test.states.length;
    test.controller.destroy();
    resolve(Response.json(metadata()));
    await flush();
    expect(test.layers).toEqual([test.foreign]);
    expect(test.states).toHaveLength(count);
  });
  it("reports tile failure instead of substituting dry rainfall", async () => {
    const test = setup();
    await flush();
    vi.mocked(test.spatial.omProtocol).mockRejectedValueOnce(
      new Error("offline"),
    );
    test.layers[1].getTile({ x: 1, y: 1 } as google.maps.Point, 5, document);
    await flush();
    expect(test.latest()).toMatchObject({ status: "error", playing: false });
    expect(test.latest().reading).toBeUndefined();
    test.controller.destroy();
  });
  it("closes a late bitmap when the selected frame changed", async () => {
    const test = setup();
    await flush();
    let resolve!: (value: { data: ImageBitmap }) => void;
    vi.mocked(test.spatial.omProtocol).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    test.layers[1].getTile({ x: 1, y: 1 } as google.maps.Point, 5, document);
    test.controller.setHour(1);
    const close = vi.fn();
    resolve({ data: { close } as unknown as ImageBitmap });
    await flush();
    expect(close).toHaveBeenCalledOnce();
    test.controller.destroy();
  });
  it("waits for pending tile reads before advancing autoplay", async () => {
    vi.useFakeTimers();
    const test = setup();
    await flush();
    let resolve!: (value: { data: ImageBitmap }) => void;
    vi.mocked(test.spatial.omProtocol).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    test.layers[1].getTile({ x: 1, y: 1 } as google.maps.Point, 5, document);
    test.controller.setPlaying(true);
    await vi.advanceTimersByTimeAsync(4000);
    expect(test.latest().index).toBe(0);
    resolve({ data: { close: vi.fn() } as unknown as ImageBitmap });
    await flush();
    await vi.advanceTimersByTimeAsync(4000);
    expect(test.latest().index).toBe(1);
    test.controller.destroy();
  });
  it.each([0, NaN])(
    "preserves zero and treats %s as missing during point lookup",
    async (value) => {
      const test = setup();
      await flush();
      vi.mocked(test.spatial.getValueFromLatLong).mockResolvedValue({ value });
      test.callbacks.get("click")?.({
        latLng: { toJSON: () => ({ lat: 3, lng: 101 }) },
      } as google.maps.MapMouseEvent);
      await flush();
      expect(test.latest().reading?.value).toBe(Number.isNaN(value) ? null : 0);
      test.controller.destroy();
    },
  );
});
