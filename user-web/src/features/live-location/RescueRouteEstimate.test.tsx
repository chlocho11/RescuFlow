import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RescueRouteEstimate } from "./RescueRouteEstimate";

const api = vi.hoisted(() => ({ invoke: vi.fn(), map: vi.fn(() => null) }));
vi.mock("../../lib/supabase", () => ({ supabase: {
  functions: { invoke: api.invoke },
  rpc: () => ({ abortSignal: async () => ({
    data: ["citizen", "volunteer"].map(participant => ({
      participant, latitude: 3.12, longitude: 101.55, observed_at: new Date().toISOString(),
    })), error: null,
  }) }),
} }));
vi.mock("../../components/maps/GoogleBasemap", () => ({ GoogleBasemap: api.map }));

it("renders the returned route and keeps the last estimate labelled if the connection drops", async () => {
  api.invoke.mockResolvedValue({ data: {
    state: "ready", destinationKind: "citizen_gps", seconds: 241, metres: 3300,
    encoded: "_p~iF~ps|U_ulLnnqC", calculatedAt: "2026-12-15T06:00:00Z",
  }, error: null });
  render(<RescueRouteEstimate reference="test-rescue" pickup={{ lat: 3.1, lng: 101.5 }} volunteer />);
  expect(await screen.findByText("5 min")).toBeVisible();
  expect(screen.getByText("3.3 km")).toBeVisible();
  await waitFor(() => expect(api.map).toHaveBeenLastCalledWith(expect.objectContaining({
    route: "_p~iF~ps|U_ulLnnqC", routeKey: "test-rescue",
    items: [
      expect.objectContaining({ liveMarker: "pickup", position: { lat: 3.1, lng: 101.5 } }),
      expect.objectContaining({ liveMarker: "citizen", position: { lat: 3.12, lng: 101.55 } }),
      expect.objectContaining({ liveMarker: "volunteer", position: { lat: 3.12, lng: 101.55 } }),
    ],
  }), undefined));
  expect(screen.getByRole("link", { name: /navigate to citizen/i })).toHaveAttribute("href", expect.stringContaining("destination=3.12%2C101.55"));
  fireEvent(window, new Event("offline"));
  expect(screen.getByText(/Last estimate/)).toBeVisible();
});

it("does not draw a route from an older service that returns the saved pickup", async () => {
  api.invoke.mockResolvedValue({ data: {
    state: "ready", seconds: 241, metres: 3300,
    encoded: "_p~iF~ps|U_ulLnnqC", calculatedAt: "2026-12-15T06:00:00Z",
  }, error: null });
  render(<RescueRouteEstimate reference="test-rescue" />);
  expect(await screen.findByText("Live routing requires the updated routing service.")).toBeVisible();
  expect(screen.queryByText("5 min")).toBeNull();
  expect(api.invoke).toHaveBeenCalledWith("rescue-route", expect.objectContaining({
    body: { missionReference: "test-rescue", hasEstimate: false },
  }));
});
