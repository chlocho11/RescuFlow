import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RescueRouteEstimate } from "./RescueRouteEstimate";

const api = vi.hoisted(() => ({ invoke: vi.fn(), map: vi.fn(() => null) }));
vi.mock("../../lib/supabase", () => ({ supabase: {
  functions: { invoke: api.invoke },
  rpc: () => ({ abortSignal: async () => ({ data: [], error: null }) }),
} }));
vi.mock("../../components/maps/GoogleBasemap", () => ({ GoogleBasemap: api.map }));

it("renders the returned route and keeps the last estimate labelled if the connection drops", async () => {
  api.invoke.mockResolvedValue({ data: {
    state: "ready", seconds: 241, metres: 3300,
    encoded: "_p~iF~ps|U_ulLnnqC", calculatedAt: "2026-12-15T06:00:00Z",
  }, error: null });
  render(<RescueRouteEstimate reference="test-rescue" />);
  expect(await screen.findByText("5 min ETA")).toBeVisible();
  expect(screen.getByText(/3.3 km remaining/)).toBeVisible();
  expect(api.map).toHaveBeenLastCalledWith(expect.objectContaining({
    route: "_p~iF~ps|U_ulLnnqC", routeKey: "test-rescue",
  }), undefined);
  fireEvent(window, new Event("offline"));
  expect(screen.getByText(/Last estimate/)).toBeVisible();
});
