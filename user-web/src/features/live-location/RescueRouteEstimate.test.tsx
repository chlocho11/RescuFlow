// Tests for Rescue Route Estimate.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RescueRouteEstimate } from "./RescueRouteEstimate";

const api = vi.hoisted(() => ({ invoke: vi.fn(), map: vi.fn(() => null) }));
vi.mock("../../lib/supabase", () => ({
  supabase: {
    functions: { invoke: api.invoke },
    rpc: () => ({
      abortSignal: async () => ({
        data: ["citizen", "volunteer"].map((participant) => ({
          participant,
          latitude: 0,
          longitude: 0.0005,
          accuracy: 5,
          observed_at: new Date().toISOString(),
        })),
        error: null,
      }),
    }),
  },
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: api.map,
}));

it("renders the returned route and keeps the last estimate labelled if the connection drops", async () => {
  api.invoke.mockResolvedValue({
    data: {
      state: "ready",
      destinationKind: "submitted_sos",
      seconds: 241,
      metres: 3300,
      encoded: "_p~iF~ps|U_ulLnnqC",
      calculatedAt: "2026-12-15T06:00:00Z",
      steps: [
        { encoded: "???gE", instruction: "Head east" },
        { encoded: "?gEgE?", instruction: "Turn left" },
      ],
    },
    error: null,
  });
  render(
    <RescueRouteEstimate
      reference="test-rescue"
      pickup={{ lat: 0.001, lng: 0.001 }}
      volunteer
    />,
  );
  expect(await screen.findByText("5 min")).toBeVisible();
  expect(screen.getByText("3.3 km")).toBeVisible();
  await waitFor(() =>
    expect(api.map).toHaveBeenLastCalledWith(
      expect.objectContaining({
        route: "_p~iF~ps|U_ulLnnqC",
        routeKey: "test-rescue",
        items: [
          expect.objectContaining({
            liveMarker: "pickup",
            position: { lat: 0.001, lng: 0.001 },
          }),
          expect.objectContaining({
            liveMarker: "citizen",
            position: { lat: 0, lng: 0.0005 },
          }),
          expect.objectContaining({
            liveMarker: "volunteer",
            position: { lat: 0, lng: 0.0005 },
          }),
        ],
      }),
      undefined,
    ),
  );
  expect(screen.getByText("Turn left")).toBeVisible();
  expect(
    screen.getByRole("link", { name: /open in google maps/i }),
  ).toHaveAttribute(
    "href",
    expect.stringContaining("destination=0.001%2C0.001"),
  );
  fireEvent(window, new Event("offline"));
  expect(screen.getByText(/Last estimate/)).toBeVisible();
});

it("does not draw a route from an older service that lacks the navigation contract", async () => {
  api.invoke.mockResolvedValue({
    data: {
      state: "ready",
      seconds: 241,
      metres: 3300,
      encoded: "_p~iF~ps|U_ulLnnqC",
      calculatedAt: "2026-12-15T06:00:00Z",
    },
    error: null,
  });
  render(<RescueRouteEstimate reference="test-rescue" />);
  expect(
    await screen.findByText(
      "Live routing requires the updated routing service.",
    ),
  ).toBeVisible();
  expect(screen.queryByText("5 min")).toBeNull();
  expect(api.invoke).toHaveBeenCalledWith(
    "rescue-route",
    expect.objectContaining({
      body: { navigationReference: "test-rescue", hasEstimate: false },
    }),
  );
});
