// Tests for Flood Hub Forecasts.
import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FloodHubForecasts } from "./FloodHubForecasts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("shows a distinct empty forecast state for Klang", async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "test-key");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ forecasts: [] })),
  );
  render(<FloodHubForecasts area="Klang" />);
  expect(
    screen.getByRole("heading", { name: "Google Flood Hub forecasts" }),
  ).toBeVisible();
  expect(
    await screen.findByText(
      "No Flood Hub forecast returned within 50 km of Klang.",
    ),
  ).toBeVisible();
});
