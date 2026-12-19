// Tests for Rain Advisories.
import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { updateRainAdvisories } from "../../../../supabase/functions/location-forecast/rainAdvisories";
import { RainAdvisories, useRainAdvisories } from "./RainAdvisories";
import type { HomeArea } from "./homeAreas";

const now = Date.parse("2026-11-10T14:15:00+08:00");
const hour = 3_600_000;
const fetchForecast = vi.hoisted(() => vi.fn());
vi.mock("../../../../supabase/functions/location-forecast/provider.ts", () => ({
  fetchLocationForecast: fetchForecast,
}));
// Handles forecast for this feature.
function forecast(probabilities: number[], fetchedAt = now) {
  return {
    area: "Subang Jaya" as const,
    fetchedAt,
    days: [],
    hours: probabilities.map((probability, index) => ({
      at: new Date(
        Date.parse("2026-11-10T15:00:00+08:00") + index * hour,
      ).toISOString(),
      temperature: 27,
      code: 61,
      probability,
      rain: 1,
      showers: 0,
    })),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("groups consecutive qualifying hours and keeps the same alert across refreshes", () => {
  const first = updateRainAdvisories(forecast([79, 80, 85, 60, 90]), [], now);
  expect(first).toMatchObject([
    {
      start: Date.parse("2026-11-10T15:00:00+08:00"),
      end: Date.parse("2026-11-10T17:00:00+08:00"),
      probability: 85,
      issuedAt: now,
    },
  ]);
  const refreshed = updateRainAdvisories(
    forecast([79, 81, 88, 60, 90], now + 900_000),
    first,
    now + 900_000,
  );
  expect(refreshed).toEqual([{ ...first[0], probability: 88 }]);
  const later = now + 3 * hour;
  const separate = updateRainAdvisories(
    forecast([79, 81, 88, 60, 90], later),
    refreshed,
    later,
  );
  expect(separate).toMatchObject([{ probability: 90, issuedAt: later }]);
  expect(separate[0].id).not.toBe(first[0].id);
});

it("skips stale forecasts and forecasts below the threshold", () => {
  expect(updateRainAdvisories(forecast([100], now - 900_000), [], now)).toEqual(
    [],
  );
  expect(updateRainAdvisories(forecast([79, 79]), [], now)).toEqual([]);
});

it("saves and serves one advisory through the scheduled forecast handler", async () => {
  vi.setSystemTime(now);
  type Cached = ReturnType<typeof forecast> & {
    rainAdvisories?: ReturnType<typeof updateRainAdvisories>;
  };
  let cache: Cached | null = null;
  let handle!: (request: Request) => Promise<Response>;
  vi.stubGlobal("Deno", {
    env: {
      get: (key: string) =>
        key === "SUPABASE_URL"
          ? "https://database.example.test"
          : "test-secret",
    },
    serve: (handler: typeof handle) => {
      handle = handler;
    },
  });
  vi.stubGlobal("fetch", async (input: string, options?: RequestInit) => {
    const url = new URL(input);
    if (url.pathname.includes("/rpc/")) {
      const { location_name } = JSON.parse(String(options?.body));
      return Response.json(
        location_name === "Subang Jaya" ? "test-lease" : null,
      );
    }
    if (options?.method === "PATCH") {
      cache = JSON.parse(String(options.body)).forecast_data;
      return Response.json([{ area: "Subang Jaya" }]);
    }
    return Response.json([{ forecast: cache, refresh_token: null }]);
  });
  fetchForecast.mockImplementation(async () =>
    forecast([79, 85, 88], Date.now()),
  );
  const entrypoints = import.meta.glob(
    "../../../../supabase/functions/location-forecast/index.ts",
  );
  await Object.values(entrypoints)[0]();
  const endpoint = "https://forecast.example.test/location-forecast";
  // Handles refresh for this feature.
  const refresh = () =>
    handle(
      new Request(endpoint, {
        method: "POST",
        headers: { Authorization: "Bearer test-secret" },
      }),
    );
  // Handles read for this feature.
  const read = () =>
    handle(new Request(endpoint + "?area=Subang+Jaya&view=rain-advisories"));
  expect((await refresh()).status).toBe(204);
  const first = await (await read()).json();
  expect(first.advisories).toHaveLength(1);
  vi.setSystemTime(now + 15 * 60_000);
  expect((await refresh()).status).toBe(204);
  expect(await (await read()).json()).toEqual(first);
  expect(fetchForecast).toHaveBeenCalledTimes(2);
});

// Handles Advisory Feed for this feature.

function AdvisoryFeed({ area }: { area: HomeArea }) {
  return <RainAdvisories area={area} advisories={useRainAdvisories(area)} />;
}

it("shows the saved advisory only for the selected town", async () => {
  vi.setSystemTime(now);
  vi.stubEnv("VITE_SUPABASE_URL", "https://forecast.example.test");
  const fetchAdvisories = vi.fn(async (url: URL) =>
    Response.json({
      advisories:
        url.searchParams.get("area") === "Subang Jaya"
          ? updateRainAdvisories(forecast([79, 85]), [], now)
          : [],
    }),
  );
  vi.stubGlobal("fetch", fetchAdvisories);
  const { rerender } = render(<AdvisoryFeed area="Subang Jaya" />);
  expect(
    await screen.findByRole("heading", {
      name: "High chance of rain in Subang Jaya",
    }),
  ).toBeVisible();
  expect(screen.getByText(/85% chance of rain/)).toBeVisible();
  rerender(<AdvisoryFeed area="Klang" />);
  expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  expect(
    fetchAdvisories.mock.calls.map(([url]) => url.searchParams.get("area")),
  ).toEqual(["Subang Jaya", "Klang"]);
});
