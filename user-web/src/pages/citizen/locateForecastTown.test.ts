// Tests for locate Forecast Town.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { locateForecastTown } from "./locateForecastTown";
import { homeAreas } from "./homeAreas";
const mocks = vi.hoisted(() => ({
  geocode: vi.fn(),
  geo: vi.fn(),
  configure: vi.fn(),
}));
vi.mock("@googlemaps/js-api-loader", () => ({
  importLibrary: async () => ({
    Geocoder: class {
      geocode = mocks.geocode;
    },
  }),
}));
vi.mock("../../components/maps/mapsLoader", () => ({
  configureMaps: mocks.configure,
}));
const now = Date.parse("2026-11-21T10:00:00Z");
// Handles component for this feature.
const component = (
  long_name: string,
  type: string,
  short_name = long_name,
) => ({ long_name, short_name, types: [type] });
// Handles place for this feature.
function place(town = "Petaling Jaya", state = "Selangor", country = "MY") {
  return {
    address_components: [
      component(town, "locality"),
      component(state, "administrative_area_level_1"),
      component("Malaysia", "country", country),
    ],
  };
}
// Handles position for this feature.
function position(
  change: Partial<GeolocationPosition> = {},
): GeolocationPosition {
  return {
    coords: {
      latitude: homeAreas["Petaling Jaya"].lat,
      longitude: homeAreas["Petaling Jaya"].lng,
      accuracy: 20,
    },
    timestamp: now,
    ...change,
  } as GeolocationPosition;
}
beforeEach(() => {
  vi.setSystemTime(now);
  mocks.geo.mockReset();
  mocks.geocode.mockReset();
  mocks.configure.mockClear();
  mocks.geo.mockImplementation((success: PositionCallback) =>
    success(position()),
  );
  mocks.geocode.mockResolvedValue({ results: [place()] });
  vi.stubGlobal("navigator", {
    geolocation: { getCurrentPosition: mocks.geo },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("resolves a fresh precise position to a verified town using structured locality", async () => {
  const result = await locateForecastTown(new AbortController().signal);
  expect(result).toMatchObject({
    area: "Petaling Jaya",
    accuracy: 20,
    observedAt: new Date(now).toISOString(),
  });
  expect(mocks.geo).toHaveBeenCalledWith(
    expect.any(Function),
    expect.any(Function),
    { timeout: 10000, maximumAge: 0, enableHighAccuracy: true },
  );
  expect(mocks.geocode).toHaveBeenCalledOnce();
});
it("handles Klang and Kuala Lumpur with supported state/country components", async () => {
  mocks.geo.mockImplementation((success: PositionCallback) =>
    success(
      position({
        coords: {
          latitude: homeAreas.Klang.lat,
          longitude: homeAreas.Klang.lng,
          accuracy: 30,
        } as GeolocationCoordinates,
      }),
    ),
  );
  mocks.geocode.mockResolvedValue({ results: [place("Klang")] });
  expect((await locateForecastTown(new AbortController().signal)).area).toBe(
    "Klang",
  );
  mocks.geo.mockImplementation((success: PositionCallback) =>
    success(
      position({
        coords: {
          latitude: homeAreas["Kuala Lumpur"].lat,
          longitude: homeAreas["Kuala Lumpur"].lng,
          accuracy: 30,
        } as GeolocationCoordinates,
      }),
    ),
  );
  mocks.geocode.mockResolvedValue({
    results: [place("Kuala Lumpur", "Wilayah Persekutuan Kuala Lumpur")],
  });
  expect((await locateForecastTown(new AbortController().signal)).area).toBe(
    "Kuala Lumpur",
  );
});
it.each([
  place("Unknown neighbourhood"),
  place("Petaling Jaya", "Penang"),
  place("Petaling Jaya", "Selangor", "SG"),
])("rejects unsupported or inconsistent provider areas", async (provider) => {
  mocks.geocode.mockResolvedValue({ results: [provider] });
  await expect(
    locateForecastTown(new AbortController().signal),
  ).rejects.toThrow(/supported town|Selangor|Kuala Lumpur/);
});
it.each([
  position({ timestamp: now - 120001 }),
  position({ timestamp: now + 5001 }),
  position({ coords: { ...position().coords, accuracy: 2001 } }),
  position({ coords: { ...position().coords, latitude: NaN } }),
])(
  "rejects stale, future, inaccurate or invalid GPS before reverse lookup",
  async (reading) => {
    mocks.geo.mockImplementation((success: PositionCallback) =>
      success(reading),
    );
    await expect(
      locateForecastTown(new AbortController().signal),
    ).rejects.toThrow();
    expect(mocks.geocode).not.toHaveBeenCalled();
  },
);
it("reports permission denial and provider failure without selecting a fallback town", async () => {
  mocks.geo.mockImplementation(
    (_success: PositionCallback, failure: PositionErrorCallback) =>
      failure({ code: 1 } as GeolocationPositionError),
  );
  await expect(
    locateForecastTown(new AbortController().signal),
  ).rejects.toThrow(/denied/);
  mocks.geo.mockImplementation((success: PositionCallback) =>
    success(position()),
  );
  mocks.geocode.mockRejectedValue(new Error("REQUEST_DENIED"));
  await expect(
    locateForecastTown(new AbortController().signal),
  ).rejects.toThrow(/lookup|manually/);
});
it.each([
  ["REQUEST_DENIED", /Google town lookup is blocked/],
  ["OVER_QUERY_LIMIT", /Google town lookup quota/],
  ["ZERO_RESULTS", /supported town/],
])("reports a safe actionable Google error for %s", async (code, message) => {
  mocks.geocode.mockRejectedValue({ code });
  await expect(
    locateForecastTown(new AbortController().signal),
  ).rejects.toThrow(message);
});
it("rejects ambiguity rather than selecting the nearest unrelated town", async () => {
  mocks.geocode.mockResolvedValue({
    results: [place("Petaling Jaya"), place("Subang Jaya")],
  });
  await expect(
    locateForecastTown(new AbortController().signal),
  ).rejects.toThrow(/reliably|supported town/);
});
it("aborts immediately and ignores late GPS and provider callbacks", async () => {
  let callback!: PositionCallback;
  mocks.geo.mockImplementation((success: PositionCallback) => {
    callback = success;
  });
  const controller = new AbortController();
  const request = locateForecastTown(controller.signal);
  controller.abort();
  await expect(request).rejects.toThrow(/cancel/i);
  callback(position());
  expect(mocks.geocode).not.toHaveBeenCalled();
  let resolve!: (value: { results: ReturnType<typeof place>[] }) => void;
  mocks.geo.mockImplementation((success: PositionCallback) =>
    success(position()),
  );
  mocks.geocode.mockImplementation(
    () =>
      new Promise((value) => {
        resolve = value;
      }),
  );
  const second = new AbortController();
  const next = locateForecastTown(second.signal);
  await vi.waitFor(() => expect(mocks.geocode).toHaveBeenCalledOnce());
  second.abort();
  await expect(next).rejects.toThrow(/cancel/i);
  resolve({ results: [place()] });
});
