// Tests for Pps Home Card.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { PpsHomeCard } from "./PpsHomeCard";
import type { PpsResult } from "./ppsRanking.mjs";
import { ppsSource } from "./ppsData";

const result: PpsResult = {
  retrievedAt: "2026-12-01T08:00:00Z",
  mode: "rules",
  options: [
    {
      id: "jkm-SEL-1",
      name: "School PPS",
      district: "Klang",
      mukim: "Meru",
      position: { lat: 3, lng: 101.4 },
      distanceKm: 2,
      occupancyPercent: 10,
      capacity: "Lower reported occupancy",
      sourceUpdatedAt: "2026-12-01T16:00:00+08:00",
      reason: "Nearest listed PPS · 10% reported occupancy.",
    },
  ],
};
it("uses the selected town fallback, right-side actions and a real map destination", async () => {
  const source = {
    load: vi.fn(async () => result),
    refresh: vi.fn(async () => {}),
  };
  render(
    <MemoryRouter>
      <PpsHomeCard area="Klang" source={source} />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "School PPS" }),
  ).toBeVisible();
  expect(
    screen.getByRole("heading", { name: "Nearest shelter" }),
  ).toBeVisible();
  expect(screen.getByText(/From Klang/)).toBeVisible();
  expect(
    screen.getByRole("button", {
      name: "Use current location for shelters",
    }),
  ).toBeVisible();
  expect(
    screen.getByRole("link", { name: "View School PPS on map" }),
  ).toHaveAttribute("href", expect.stringContaining("record=jkm-SEL-1"));
  fireEvent.click(screen.getByRole("button", { name: "Refresh shelters" }));
  await waitFor(() => expect(source.refresh).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(source.load).toHaveBeenCalledTimes(2));
});
it("keeps the old recommendations on refresh failure with a retryable icon", async () => {
  const source = {
    load: vi.fn(async () => result),
    refresh: vi.fn(async () => {
      throw Error("failed");
    }),
  };
  render(
    <MemoryRouter>
      <PpsHomeCard area="Klang" source={source} />
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: "School PPS" });
  fireEvent.click(screen.getByRole("button", { name: "Refresh shelters" }));
  expect(await screen.findByText(/Couldn’t refresh shelters/)).toBeVisible();
  expect(screen.getByRole("heading", { name: "School PPS" })).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Refresh shelters" }),
  ).not.toBeDisabled();
});
it("does not invent a shelter when JKM returns no active PPS", async () => {
  render(
    <MemoryRouter>
      <PpsHomeCard
        area="Klang"
        source={{
          load: async () => ({ ...result, options: [] }),
          refresh: async () => {},
        }}
      />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText(
      "No active flood shelters listed in the supported areas.",
    ),
  ).toBeVisible();
});
it("shows the snapshot but disables PPS refresh on static Hosting", async () => {
  vi.stubEnv("DEV", false);
  const load = vi.spyOn(ppsSource, "load").mockResolvedValue(result);
  const refresh = vi.spyOn(ppsSource, "refresh");
  try {
    render(
      <MemoryRouter>
        <PpsHomeCard area="Klang" />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "School PPS" }),
    ).toBeVisible();
    const button = screen.getByRole("button", { name: "Refresh unavailable" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(refresh).not.toHaveBeenCalled();
  } finally {
    load.mockRestore();
    refresh.mockRestore();
    vi.unstubAllEnvs();
  }
});
