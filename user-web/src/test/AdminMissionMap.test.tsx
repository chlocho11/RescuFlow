import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MissionLiveMap } from "../../../admin-web/src/pages/MissionLiveMap";

const fixture = vi.hoisted(() => {
  const locations = [
    {
      reference: "case",
      participant: "citizen",
      latitude: 3.1,
      longitude: 101.5,
      accuracy: 10,
      observed_at: "2026-01-01T11:59:00Z",
    },
    {
      reference: "case",
      participant: "volunteer",
      latitude: 3.2,
      longitude: 101.6,
      accuracy: 12,
      observed_at: "2026-01-01T11:58:00Z",
    },
  ];
  return {
    stale: false,
    error: false,
    now: Date.parse("2026-01-01T12:00:00Z"),
    routeState: "unavailable",
    locations,
    initialLocations: locations,
  };
});

vi.mock("../../../admin-web/src/pages/liveRescueLocations", () => ({
  useLiveRescueLocations: () => ({
    error: fixture.error,
    now: fixture.now,
    locations: fixture.locations,
  }),
  rescueLocationAge: (fix: { observed_at: string }, value: number) =>
    Math.max(0, value - Date.parse(fix.observed_at)),
  rescueLocationIsStale: () => fixture.stale,
}));

vi.mock("../features/live-location/useRescueRoute", () => ({
  useRescueRoute: () => ({ reference: "case", state: fixture.routeState }),
}));

vi.mock("../features/live-location/RescueRouteEstimate", () => ({
  pickupMarker: (point?: { lat: number; lng: number }) =>
    point ? [{ id: "confirmed-pickup" }] : [],
  RouteEstimate: ({ result }: { result: { state: string } }) => (
    <div>{result.state}</div>
  ),
}));

vi.mock("../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: ({ items }: { items: { id: string }[] }) => (
    <div data-testid="map-markers">
      {items.map((item) => item.id).join(" ")}
    </div>
  ),
}));

afterEach(() => {
  cleanup();
  fixture.stale = false;
  fixture.error = false;
  fixture.locations = [...fixture.initialLocations];
});

it("shows route service failure with fresh volunteer GPS", () => {
  render(<MissionLiveMap reference="case" />);
  expect(screen.getByText("unavailable")).toBeVisible();
});

it("hides route when volunteer GPS is old", () => {
  fixture.stale = true;
  render(<MissionLiveMap reference="case" />);
  expect(screen.getByText("waiting_for_volunteer_gps")).toBeVisible();
});

it("shows submitted and participant positions when the location feed errors", () => {
  fixture.error = true;
  render(
    <MissionLiveMap
      reference="case"
      point={{ lat: 3.3, lng: 101.7 }}
    />,
  );

  expect(screen.getByTestId("map-markers")).toHaveTextContent(
    "confirmed-pickup citizen:case volunteer:case",
  );
  expect(
    screen
      .getByLabelText("Citizen and Volunteer locations")
      .querySelectorAll("article"),
  ).toHaveLength(2);
  expect(screen.getByText("Citizen location")).toBeVisible();
  expect(screen.getByText("Volunteer location")).toBeVisible();
  expect(screen.queryByText("Submitted SOS location")).toBeNull();
  expect(screen.getAllByText("Recent")).toHaveLength(2);
  expect(screen.getByText(/3\.10000, 101\.50000/)).toBeVisible();
  expect(screen.getByText(/3\.20000, 101\.60000/)).toBeVisible();
  expect(
    screen.getByText(/Any saved positions are shown only until they expire/),
  ).toBeVisible();
});

it("shows waiting and unavailable states when participant GPS is missing", () => {
  fixture.locations = [];
  render(<MissionLiveMap reference="case" />);
  expect(screen.getAllByText("Waiting")).toHaveLength(2);

  cleanup();
  fixture.error = true;
  render(<MissionLiveMap reference="case" />);
  expect(screen.getAllByText("Unavailable")).toHaveLength(2);
});
