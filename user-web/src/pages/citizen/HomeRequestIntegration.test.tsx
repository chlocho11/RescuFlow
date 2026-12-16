// Tests for Home Request Integration.
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { CitizenHome } from "./CitizenHome";
const identity = vi.hoisted(() => ({ uid: "owner" as string | null }));
const load = vi.hoisted(() => vi.fn());
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: identity.uid ? { uid: identity.uid } : null }),
}));
vi.mock("./trackingData", () => ({
  trackingUpdateIntervalMs: 5000,
  trackingSource: { load },
}));
vi.mock("./LocationForecast", () => ({
  LocationForecastPanel: () => <div>Forecast</div>,
}));
vi.mock("./useOfficialWeatherWarnings", () => ({
  useOfficialWeatherWarnings: () => ({ feed: null, retry: vi.fn() }),
}));
vi.mock("./OfficialWarningAlerts", () => ({
  OfficialWeatherWarnings: () => null,
}));
vi.mock("./NearbyTownReadings", () => ({
  useTownObservations: () => undefined,
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Basemap</div>,
}));
vi.mock("./homeData", async (importOriginal) => {
  const original = await importOriginal<typeof import("./homeData")>();
  return {
    ...original,
    homeDataSource: {
      load: async () => ({
        awareness: { status: "unavailable" },
        request: { status: "unavailable" },
      }),
    },
  };
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  identity.uid = "owner";
  load.mockReset();
});
it("connects the default Home to confirmed owned Track state independently of awareness", async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://configured.example");
  vi.useFakeTimers();
  load.mockResolvedValue({
    status: "ready",
    records: [
      {
        reference: "TEST-OWNED",
        status: "En route",
        submittedAt: "2026-11-21T12:00:00Z",
      },
    ],
  });
  const view = render(
    <MemoryRouter>
      <CitizenHome />
    </MemoryRouter>,
  );
  await act(async () => {});
  expect(screen.getByRole("link", { name: "SOS" })).toHaveAttribute(
    "href",
    "/sos",
  );
  expect(
    screen.getByRole("link", { name: /Track active SOS/ }),
  ).toHaveAttribute("href", "/track");
  load.mockResolvedValue({
    status: "ready",
    records: [
      {
        reference: "TEST-OWNED",
        status: "Completed",
        submittedAt: "2026-11-21T12:00:00Z",
      },
    ],
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  expect(screen.getByRole("link", { name: "SOS" })).toHaveAttribute(
    "href",
    "/sos",
  );
  identity.uid = null;
  view.rerender(
    <MemoryRouter>
      <CitizenHome />
    </MemoryRouter>,
  );
  expect(screen.queryByText("TEST-OWNED")).toBeNull();
  expect(screen.queryByRole("link", { name: /Track active SOS/ })).toBeNull();
});
