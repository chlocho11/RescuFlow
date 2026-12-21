// Tests for Google Basemap.
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { importLibrary } from "@googlemaps/js-api-loader";
import { GoogleBasemap } from "./GoogleBasemap";
import {
  createRainForecast,
  type RainForecastController,
} from "./rainForecast";

vi.mock("@googlemaps/js-api-loader", () => ({
  setOptions: vi.fn(),
  importLibrary: vi.fn(),
}));
vi.mock("./rainForecast", () => ({ createRainForecast: vi.fn() }));
const load = vi.mocked(importLibrary);
const setZoom = vi.fn();
const fitBounds = vi.fn();
const setOptions = vi.fn();
const layers: unknown[] = [];
let tilesLoaded: () => void;
const mapConstructor = vi.fn(function () {
  return {
    setZoom,
    setOptions,
    fitBounds,
    panTo: vi.fn(),
    addListener: vi.fn(() => ({ remove: vi.fn() })),
    overlayMapTypes: {
      push: (layer: unknown) => layers.push(layer),
      getArray: () => layers,
      removeAt: (index: number) => layers.splice(index, 1),
    },
  };
});
const props = { items: [], onSelect: vi.fn(), zoom: 9 };

it("shows noninteractive warning districts and removes them when cleared", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  const setMap = vi.fn();
  const polygon = vi.fn(function () { return { setMap }; });
  Object.assign(google.maps, { Polygon: polygon });
  const paths = [[[{ lat: 3, lng: 101 }, { lat: 3.1, lng: 101 }, { lat: 3, lng: 101.1 }]]];
  const { rerender } = render(<GoogleBasemap {...props} warningDistrictPolygons={paths} />);
  await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
  act(() => tilesLoaded());
  expect(polygon).toHaveBeenCalledWith(expect.objectContaining({ paths: paths[0], fillOpacity: 0.2, clickable: false }));
  rerender(<GoogleBasemap {...props} warningDistrictPolygons={[]} />);
  expect(setMap).toHaveBeenCalledWith(null);
});

it("fits the nationwide overview on entry and does not refit during manual zoom", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  const overviewBounds = { south: 0.8, west: 98.8, north: 7.6, east: 119.6 };
  const { rerender } = render(<GoogleBasemap {...props} />);
  await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
  act(() => tilesLoaded());
  const overview = { ...props, overviewBounds };
  rerender(<GoogleBasemap {...overview} />);
  expect(fitBounds).toHaveBeenCalledWith(overviewBounds, {
    top: 24,
    right: 56,
    bottom: 24,
    left: 72,
  });
  rerender(<GoogleBasemap {...overview} zoom={7} />);
  expect(fitBounds).toHaveBeenCalledOnce();
  rerender(<GoogleBasemap {...props} />);
  rerender(<GoogleBasemap {...overview} />);
  expect(fitBounds).toHaveBeenCalledTimes(2);
});

it("loads Forecast only when enabled and disposes its controller when switching to radar", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  const controller = {
    setHour: vi.fn(),
    setPlaying: vi.fn(),
    retry: vi.fn(),
    destroy: vi.fn(),
  };
  vi.mocked(createRainForecast).mockReturnValue(controller);
  const controllerRef: { current: RainForecastController | null } = {
    current: null,
  };
  const publish = vi.fn();
  const { rerender, unmount } = render(
    <GoogleBasemap
      {...props}
      forecastMode={false}
      forecastControllerRef={controllerRef}
      onForecastState={publish}
    />,
  );
  await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
  act(() => tilesLoaded());
  expect(createRainForecast).not.toHaveBeenCalled();
  rerender(
    <GoogleBasemap
      {...props}
      forecastMode
      forecastControllerRef={controllerRef}
      onForecastState={publish}
    />,
  );
  expect(createRainForecast).toHaveBeenCalledOnce();
  expect(controllerRef.current).toBe(controller);
  expect(setOptions).toHaveBeenCalledWith({ minZoom: 4, maxZoom: 10 });
  rerender(
    <GoogleBasemap
      {...props}
      forecastMode={false}
      radarMode
      forecastControllerRef={controllerRef}
      onForecastState={publish}
    />,
  );
  expect(controller.destroy).toHaveBeenCalledOnce();
  expect(controllerRef.current).toBeNull();
  unmount();
  expect(controller.destroy).toHaveBeenCalledOnce();
});

it.each([
  [0, "is-dry", "0.0 mm"],
  [11, "is-elevated", "11.0 mm"],
  [31, "is-severe", "31.0 mm"],
  [61, "is-severe", "61.0 mm"],
  [null, "has-no-reading", "Unavailable"],
] as const)(
  "classifies rainfall %s and labels the hourly reading",
  async (oneHourMm, pinClass, label) => {
    vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
    const nodes: HTMLElement[] = [];
    Object.assign(google.maps, {
      marker: {
        AdvancedMarkerElement: class {
          constructor(options: { content: HTMLElement }) {
            nodes.push(options.content);
          }
          addEventListener() {}
          removeEventListener() {}
        },
      },
    });
    const station = {
      id: "rain",
      title: "Rain gauge",
      kind: "rainfall" as const,
      position: { lat: 3, lng: 101 },
      summary: "",
      meta: "",
      status: "",
      sample: false,
      rainfall: {
        state: "SEL",
        district: "Klang",
        oneHourMm,
        observedAt: new Date(Date.now() - 31 * 60_000).toISOString(),
        retrievedAt: null,
      },
    };
    render(
      <GoogleBasemap
        {...props}
        items={[station]}
        publicMarkers
        activeStationId="rain"
      />,
    );
    await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
    act(() => tilesLoaded());
    expect(nodes[0]).toHaveClass("citizen-rain-pin", "is-selected", pinClass);
    expect(nodes[0].textContent).toBe(label);
  },
);

it.each([
  ["normal", false, "is-normal"],
  ["alert", false, "is-elevated"],
  ["warning", false, "is-elevated"],
  ["danger", false, "is-severe"],
  ["unknown", true, "is-severe"],
] as const)(
  "styles a %s water reading (older than 30 min: %s) and reveals the selected station",
  async (condition, olderReading, pinClass) => {
    vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
    const nodes: HTMLElement[] = [];
    const marker = class {
      constructor(options: { content: HTMLElement }) {
        nodes.push(options.content);
      }
      addEventListener() {}
      removeEventListener() {}
    };
    Object.assign(google.maps, { marker: { AdvancedMarkerElement: marker } });
    const station = {
      id: "river",
      title: "Sg. Rasau",
      kind: "station" as const,
      position: { lat: 3, lng: 101 },
      summary: "",
      meta: "",
      status: "",
      sample: false,
      waterLevel: {
        levelM: 2.51,
        observedAt: new Date(
          Date.now() - (olderReading ? 31 * 60_000 : 0),
        ).toISOString(),
        retrievedAt: null,
        district: "Klang",
        condition,
        thresholds: olderReading
          ? { alertM: 1, warningM: 1.5, dangerM: 2.5 }
          : undefined,
      },
    };
    const { rerender } = render(
      <GoogleBasemap {...props} items={[station]} publicMarkers />,
    );
    await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
    act(() => tilesLoaded());
    expect(nodes[0]).toHaveClass(pinClass);
    expect(
      nodes[0].querySelector(".citizen-water-pin-label")?.textContent,
    ).toBe("2.51 m");
    expect(nodes[0]).not.toHaveClass("is-selected");
    rerender(
      <GoogleBasemap
        {...props}
        items={[station]}
        publicMarkers
        activeStationId="river"
      />,
    );
    expect(nodes.at(-1)).toHaveClass("is-selected");
  },
);

beforeEach(() => {
  vi.clearAllMocks();
  layers.length = 0;
  vi.stubGlobal("google", {
    maps: {
      event: {
        addListenerOnce: (
          _map: unknown,
          _event: string,
          callback: () => void,
        ) => {
          tilesLoaded = callback;
          return { remove: vi.fn() };
        },
      },
      Size: class {},
      ImageMapType: class {},
    },
  });
  load
    .mockReset()
    .mockImplementation(async (library) =>
      library === "maps" ? ({ Map: mapConstructor } as never) : ({} as never),
    );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("explains missing configuration without requesting a map", () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "");
  render(<GoogleBasemap {...props} />);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Google Maps is not configured",
  );
  expect(load).not.toHaveBeenCalled();
});

it("keeps the map host visible when the initial tiles are late and clears the message on arrival", async () => {
  vi.useFakeTimers();
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  render(<GoogleBasemap {...props} />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20_001);
  });
  expect(screen.getByLabelText("Google map of Selangor")).toBeVisible();
  act(() => tilesLoaded());
  expect(screen.queryByRole("status")).toBeNull();
});

it("automatically retries a failed SDK request and loads the map", async () => {
  vi.useFakeTimers();
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  load.mockRejectedValueOnce(new Error("offline"));
  render(<GoogleBasemap {...props} />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5_000);
  });
  expect(mapConstructor).toHaveBeenCalledTimes(1);
  act(() => tilesLoaded());
  expect(screen.queryByRole("status")).toBeNull();
});

it("keeps an in-page retry when both SDK attempts fail", async () => {
  vi.useFakeTimers();
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  load
    .mockRejectedValueOnce(new Error("offline"))
    .mockRejectedValueOnce(new Error("still offline"));
  render(<GoogleBasemap {...props} />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5_000);
  });
  expect(screen.getByRole("button", { name: "Retry map" })).toBeVisible();
  await act(async () =>
    screen.getByRole("button", { name: "Retry map" }).click(),
  );
  expect(mapConstructor).toHaveBeenCalledTimes(1);
});

it("adds and removes radar without rebuilding the basemap", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  const { rerender } = render(<GoogleBasemap {...props} radarMode={false} />);
  await waitFor(() => expect(mapConstructor).toHaveBeenCalledTimes(1));
  act(() => tilesLoaded());
  const frame = { time: 1_800_000_000, path: "/v2/radar/test" };
  rerender(<GoogleBasemap {...props} zoom={7} radarMode radarFrame={frame} />);
  expect(layers).toHaveLength(1);
  expect(setZoom).toHaveBeenLastCalledWith(7);
  rerender(<GoogleBasemap {...props} radarMode={false} />);
  expect(layers).toHaveLength(0);
  expect(setZoom).toHaveBeenLastCalledWith(9);
  expect(mapConstructor).toHaveBeenCalledTimes(1);
});

it("uses status and ownership styling for real case markers", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  const nodes: HTMLElement[] = [];
  Object.assign(google.maps, {
    marker: {
      AdvancedMarkerElement: class {
        constructor(options: { content: HTMLElement }) {
          nodes.push(options.content);
        }
        addEventListener() {}
        removeEventListener() {}
      },
    },
  });
  const base = {
    id: "case-1",
    title: "Assigned · Your mission",
    kind: "case" as const,
    position: { lat: 3, lng: 101 },
    summary: "",
    meta: "",
    status: "",
    sample: false,
    caseStatus: "assigned" as const,
    ownAssignment: true,
  };
  render(
    <GoogleBasemap
      {...props}
      items={[
        base,
        { ...base, id: "case-2", caseStatus: "en_route", ownAssignment: false },
      ]}
      publicMarkers
    />,
  );
  await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
  act(() => tilesLoaded());
  expect(nodes[0]).toHaveClass("case-assigned", "is-own-assignment");
  expect(nodes[1]).toHaveClass("case-en_route");
  expect(nodes[1]).not.toHaveClass("is-own-assignment");
});

it.each([
  ["High", "urgency-high"],
  ["Medium", "urgency-medium"],
  ["Low", "urgency-low"],
  ["", "urgency-unassessed"],
])(
  "creates a priority marker for an admin case pin with %s priority",
  async (priority, urgencyClass) => {
    vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
    const nodes: HTMLElement[] = [];
    Object.assign(google.maps, {
      marker: {
        AdvancedMarkerElement: class {
          constructor(options: { content: HTMLElement }) {
            nodes.push(options.content);
          }
          addEventListener() {}
          removeEventListener() {}
        },
      },
    });
    const item = {
      id: "approved-case",
      title: "Submitted SOS location",
      kind: "case" as const,
      position: { lat: 3, lng: 101 },
      summary: "",
      meta: "",
      status: priority,
      sample: false,
    };
    render(<GoogleBasemap {...props} items={[item]} />);
    await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
    act(() => tilesLoaded());
    expect(nodes[0]).toHaveClass(
      "citizen-map-marker",
      "case",
      urgencyClass,
    );
  },
);

it("fits loaded cases once and does not reset a manually panned map on identical polling results", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  Object.assign(google.maps, {
    marker: {
      AdvancedMarkerElement: class {
        addEventListener() {}
        removeEventListener() {}
      },
    },
  });
  const item = {
    id: "one",
    title: "Test case",
    kind: "case" as const,
    position: { lat: 3, lng: 101 },
    summary: "",
    meta: "",
    status: "Assigned",
    sample: false,
  };
  const view = render(
    <GoogleBasemap
      {...props}
      fitItems
      items={[item, { ...item, id: "two", position: { lat: 3.1, lng: 101.2 } }]}
    />,
  );
  await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
  expect(fitBounds).not.toHaveBeenCalled();
  act(() => tilesLoaded());
  expect(fitBounds).toHaveBeenCalledWith(
    { north: 3.1, south: 3, east: 101.2, west: 101 },
    40,
  );
  view.rerender(
    <GoogleBasemap
      {...props}
      fitItems
      items={[
        { ...item },
        { ...item, id: "two", position: { lat: 3.1, lng: 101.2 } },
      ]}
    />,
  );
  expect(fitBounds).toHaveBeenCalledOnce();
  view.rerender(
    <GoogleBasemap
      {...props}
      fitItems
      items={[{ ...item, position: { lat: 4, lng: 102 } }]}
    />,
  );
  expect(fitBounds).toHaveBeenCalledTimes(2);
});
it("replaces the loading message on SDK authentication failure", async () => {
  vi.stubEnv("VITE_GOOGLE_MAPS_API_KEY", "test-key");
  render(<GoogleBasemap {...props} />);
  await waitFor(() => expect(mapConstructor).toHaveBeenCalled());
  act(() =>
    (window as Window & { gm_authFailure?: () => void }).gm_authFailure?.(),
  );
  expect(screen.getByRole("button", { name: "Retry map" })).toBeVisible();
  act(() => tilesLoaded());
  expect(screen.getByRole("status")).toHaveTextContent(
    "Google Maps could not load",
  );
});
