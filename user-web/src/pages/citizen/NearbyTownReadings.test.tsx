// Tests for Nearby Town Readings.
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NearbyTownReadings } from "./NearbyTownReadings";
import type {
  CitizenMapRecord,
  CitizenMapSnapshot,
} from "../../components/maps/citizenMapData";
import { homeAreas } from "./homeAreas";

const loaders = vi.hoisted(() => ({
  water: vi.fn(),
  rain: vi.fn(),
  warnings: vi.fn(),
}));
vi.mock("./officialWeatherWarnings", async (original) => ({
  ...(await original<typeof import("./officialWeatherWarnings")>()),
  loadOfficialWarningCache: loaders.warnings,
}));
vi.mock("../../components/maps/selangorWaterLevels", () => ({
  loadSelangorWaterLevels: loaders.water,
}));
vi.mock("../../components/maps/jpsRainfall", () => ({
  loadJpsRainfall: loaders.rain,
}));
const now = Date.parse("2026-11-21T08:00:00Z");
const record: CitizenMapRecord = {
  id: "test-station",
  title: "TEST ONLY river",
  kind: "station",
  position: homeAreas.Klang,
  summary: "",
  meta: "",
  status: "Observation",
  sample: false,
  waterLevel: {
    levelM: 4.2,
    observedAt: new Date(now - 60000).toISOString(),
    retrievedAt: null,
    district: "Klang",
    condition: "warning",
  },
};
beforeEach(() => {
  vi.setSystemTime(now);
  loaders.water.mockReset();
  loaders.rain.mockReset();
  loaders.water.mockResolvedValue({ status: "ready", records: [record] });
  loaders.rain.mockResolvedValue({ status: "ready", records: [] });
  loaders.warnings.mockResolvedValue(null);
});
it("combines official warnings with observations, shows three priority updates and expands all inside the list", async () => {
  loaders.water.mockResolvedValue({
    status: "ready",
    records: Array.from({ length: 7 }, (_, index) => ({
      ...record,
      id: `test-${index}`,
      title: `TEST ONLY station ${index}`,
      position: {
        lat: homeAreas.Klang.lat + index * 0.01,
        lng: homeAreas.Klang.lng,
      },
    })),
  });
  loaders.warnings.mockResolvedValue([
    {
      warnings_fetched_at: new Date(now).toISOString(),
      selangor_warnings: [
        {
          title: "THUNDERSTORMS WARNING",
          detail: "TEST ONLY Selangor (Petaling)",
          issuedAt: new Date(now - 60000).toISOString(),
          validFrom: new Date(now - 60000).toISOString(),
          validTo: new Date(now + 60000).toISOString(),
        },
      ],
    },
  ]);
  render(
    <MemoryRouter>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  await screen.findByRole("button", { name: "View all (8)" });
  expect(screen.getAllByRole("link")).toHaveLength(3);
  expect(screen.getAllByRole("link")[0]).toHaveAccessibleName(
    /Official weather warning/,
  );
  fireEvent.click(screen.getByRole("button", { name: "View all (8)" }));
  expect(screen.getAllByRole("link")).toHaveLength(8);
  expect(
    screen.getByRole("link", { name: /Official weather warning · Petaling/ }),
  ).toHaveAttribute("href", expect.stringContaining("/alerts?area="));
  expect(screen.getByText(/Nearest covered town: Shah Alam/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Show priority three" }));
  expect(screen.getAllByRole("link")).toHaveLength(3);
});
afterEach(() => {
  vi.useRealTimers();
});
it("shows structured nearby observations with a station map destination", async () => {
  render(
    <MemoryRouter>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  const link = await screen.findByRole("link", {
    name: /Water level · warning/,
  });
  expect(link).toHaveAttribute(
    "href",
    "/map?area=Klang&category=station&record=test-station",
  );
  expect(screen.getByText(/4.20 m at station datum · 0.0 km/)).toBeVisible();
  expect(screen.getByText(/Within 30 km of Klang town centre/)).toBeVisible();
});
it("uses Volunteer map destinations and preserves partial source failures", async () => {
  loaders.rain.mockRejectedValue(new Error("offline"));
  render(
    <MemoryRouter initialEntries={["/volunteer/home"]}>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("Rainfall data is unavailable."),
  ).toBeVisible();
  expect(
    screen.getByRole("link", { name: /Water level · warning/ }),
  ).toHaveAttribute(
    "href",
    "/volunteer/map?area=Klang&category=station&record=test-station",
  );
});
it("does not show a late response for the previous town", async () => {
  let resolveFirst!: (value: CitizenMapSnapshot) => void;
  loaders.water.mockImplementationOnce(
    () =>
      new Promise<CitizenMapSnapshot>((resolve) => {
        resolveFirst = resolve;
      }),
  );
  const { rerender } = render(
    <MemoryRouter>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  await waitFor(() => expect(loaders.water).toHaveBeenCalledOnce());
  rerender(
    <MemoryRouter>
      <NearbyTownReadings area="Kajang" />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText(/No fresh station readings available within 30 km/),
  ).toBeVisible();
  await act(async () => {
    resolveFirst({ status: "ready", records: [record] });
  });
  expect(screen.queryByText("TEST ONLY river")).toBeNull();
  expect(screen.getByText(/Within 30 km of Kajang town centre/)).toBeVisible();
});
it("retains dated observations neutrally when they become 30 minutes old", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  loaders.water.mockResolvedValue({
    status: "ready",
    records: [
      {
        ...record,
        waterLevel: {
          ...record.waterLevel!,
          observedAt: new Date(now - 30 * 60000 + 1000).toISOString(),
        },
      },
    ],
  });
  await act(async () => {
    render(
      <MemoryRouter>
        <NearbyTownReadings area="Klang" />
      </MemoryRouter>,
    );
  });
  expect(
    screen.getByRole("link", { name: /Water level · warning/ }),
  ).toBeVisible();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1001);
  });
  expect(screen.queryByText("TEST ONLY river")).toBeNull();
  fireEvent.click(
    screen.getByRole("button", { name: "Previous readings (1)" }),
  );
  expect(screen.getByText("TEST ONLY river")).toBeVisible();
  expect(screen.getByText("Previous observation")).toBeVisible();
});

it("keeps dated history separate from fresh warnings and resets expansion on town changes", async () => {
  loaders.water.mockResolvedValue({
    status: "ready",
    records: Array.from({ length: 5 }, (_, index) => ({
      ...record,
      id: `old-${index}`,
      title: `TEST ONLY old ${index}`,
      waterLevel: {
        ...record.waterLevel!,
        observedAt: new Date(now - 86400000).toISOString(),
      },
    })),
  });
  loaders.warnings.mockResolvedValue([
    {
      warnings_fetched_at: new Date(now).toISOString(),
      selangor_warnings: [
        {
          title: "THUNDERSTORMS WARNING",
          detail: "TEST ONLY Selangor (Petaling)",
          issuedAt: new Date(now - 60000).toISOString(),
          validFrom: new Date(now - 60000).toISOString(),
          validTo: new Date(now + 60000).toISOString(),
        },
      ],
    },
  ]);
  const view = render(
    <MemoryRouter>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: /Official weather warning/ }),
  ).toBeVisible();
  const previous = screen.getByRole("button", {
    name: "Previous readings (5)",
  });
  expect(previous).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText("TEST ONLY old 0")).toBeNull();
  fireEvent.click(previous);
  expect(screen.getAllByText("Previous observation")).toHaveLength(3);
  fireEvent.click(
    screen.getByRole("button", { name: "View all previous readings (5)" }),
  );
  expect(screen.getAllByText("Previous observation")).toHaveLength(5);
  view.rerender(
    <MemoryRouter>
      <NearbyTownReadings area="Kajang" />
    </MemoryRouter>,
  );
  await screen.findByText(/Within 30 km of Kajang/);
  view.rerender(
    <MemoryRouter>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("button", { name: "Previous readings (5)" }),
  ).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText("TEST ONLY old 0")).toBeNull();
});

it("retains old zero rainfall without presenting a current alert", async () => {
  loaders.water.mockResolvedValue({ status: "ready", records: [] });
  loaders.rain.mockResolvedValue({
    status: "ready",
    records: [
      {
        ...record,
        id: "old-zero",
        kind: "rainfall",
        waterLevel: undefined,
        rainfall: {
          state: "Selangor",
          district: "Klang",
          oneHourMm: 0,
          observedAt: new Date(now - 86400000).toISOString(),
          retrievedAt: null,
        },
      },
    ],
  });
  render(
    <MemoryRouter>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  const previous = await screen.findByRole("button", {
    name: "Previous readings (1)",
  });
  expect(screen.queryByText("Previous observation")).toBeNull();
  fireEvent.click(previous);
  expect(screen.getByText("Previous observation")).toBeVisible();
  expect(screen.getByText(/0.0 mm in the last hour/)).toBeVisible();
  expect(
    screen
      .getByRole("link", { name: /Previous observation/ })
      .querySelector("time"),
  ).toHaveAttribute("dateTime", new Date(now - 86400000).toISOString());
});

it("keeps the numeric observation and actual update timestamp during manual refresh failure", async () => {
  render(
    <MemoryRouter>
      <NearbyTownReadings area="Klang" />
    </MemoryRouter>,
  );
  await screen.findByRole("link", { name: /Water level · warning/ });
  const observed = screen
    .getByRole("link", { name: /Water level · warning/ })
    .querySelector("time")?.dateTime;
  loaders.water.mockRejectedValue(new Error("TEST ONLY offline"));
  loaders.rain.mockRejectedValue(new Error("TEST ONLY offline"));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw Error("TEST ONLY provider offline");
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Refresh latest" }));
  await screen.findByText("Water-level and rainfall data are unavailable.");
  expect(screen.getByText(/4.20 m at station datum/)).toBeVisible();
  expect(
    screen
      .getByRole("link", { name: /Water level · warning/ })
      .querySelector("time")?.dateTime,
  ).toBe(observed);
  expect(
    screen.getByText(/Latest official weather check failed/),
  ).toBeVisible();
  vi.unstubAllGlobals();
});
