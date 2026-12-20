// Tests for Flood Home.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { FloodHome } from "./FloodHome";
import type { TownObservations } from "../citizen/NearbyTownReadings";
const observed = vi.hoisted(() => ({
  value: undefined as TownObservations | undefined,
}));
vi.mock("../citizen/NearbyTownReadings", () => ({
  useTownObservations: () => observed.value,
}));
vi.mock("../citizen/useLocationForecast", () => ({
  useLocationForecast: () => ({ failed: true, data: undefined }),
}));
vi.mock("../../app/context", () => ({ useSession: () => ({ session: null }) }));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Shared map</div>,
}));
it("uses the same awareness content and changes only the role-specific slots", async () => {
  render(
    <MemoryRouter initialEntries={["/volunteer/home"]}>
      <FloodHome
        variant="volunteer"
        controls={<div>Availability control</div>}
        primaryShortcut={<button>Active mission</button>}
        dataSource={{
          load: async () => ({
            awareness: {
              status: "ready",
              advisory: {
                title: "Flood warning",
                detail: "Example warning",
                source: "Test source",
                observedAt: null,
                fetchedAt: null,
                alertId: "w-1",
              },
              rainfall: {
                label: "32 mm",
                detail: "One hour",
                source: "Test source",
                observedAt: null,
                fetchedAt: null,
              },
            },
            request: { status: "empty" },
          }),
        }}
      />
    </MemoryRouter>,
  );
  expect(await screen.findByText("32 mm")).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "Flood warning" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Availability control")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Active mission" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Request rescue" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Your rescue request" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Map" })).toHaveAttribute(
    "href",
    expect.stringContaining("/volunteer/map?"),
  );
  expect(
    screen.getByRole("button", { name: "Favourite places" }),
  ).toHaveAttribute("aria-haspopup", "dialog");
});

it("keeps saved measurements visible with accessible observation date and no stale label", () => {
  const stamp = "2026-11-30T08:00:00+08:00";
  observed.value = {
    area: "Klang",
    now: Date.parse("2026-12-01T08:00:00+08:00"),
    rainfall: {
      observedAt: stamp,
      value: "35.0 mm in the last hour",
      distanceKm: 1,
      label: "Previous observation",
      record: {
        id: "TEST-rain",
        kind: "rainfall",
        title: "TEST ONLY station",
        position: { lat: 3, lng: 101 },
        summary: "",
        meta: "",
        sample: false,
        status: "Observation",
      },
    },
  };
  try {
    render(
      <MemoryRouter>
        <FloodHome
          showLocationForecast
          dataSource={{
            load: async () => ({
              awareness: { status: "unavailable" },
              request: { status: "empty" },
            }),
          }}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText("35.0 mm")).toBeVisible();
    expect(screen.queryByText(/Historical reading|out of date/i)).not.toBeInTheDocument();
    expect(screen.getByText(/TEST ONLY station/).textContent).toMatch(/30 Nov/);
  } finally {
    observed.value = undefined;
  }
});
