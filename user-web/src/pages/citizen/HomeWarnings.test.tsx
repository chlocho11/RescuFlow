// Tests for Home Warnings.
import { render, screen, within, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { HomeWarnings } from "./HomeWarnings";
import { useHomeWarningFeeds } from "./useHomeWarningFeeds";
import * as warningCache from "./officialWeatherWarnings";

it("shows unavailable current data and empty favourites without an all-clear", () => {
  render(
    <MemoryRouter>
      <HomeWarnings
        area="Kajang"
        currentFeed={{ status: "unavailable", entries: [] }}
        favourites={[]}
        onRetry={() => {}}
      />
    </MemoryRouter>,
  );
  expect(screen.getByText("Official warnings are unavailable.")).toBeVisible();
  expect(screen.getByText("No favourite locations saved.")).toBeVisible();
  expect(screen.queryByText("No active official warnings.")).toBeNull();
  expect(screen.queryByRole("link", { name: "View more" })).toBeNull();
  expect(
    screen.getByRole("button", { name: "Refresh weather warnings" }),
  ).toBeVisible();
});

it("derives both groups from one upstream district cache and shows only matching warnings", async () => {
  const now = Date.now();
  const load = vi
    .spyOn(warningCache, "loadOfficialWarningCache")
    .mockResolvedValue([
      {
        warnings_fetched_at: new Date(now - 60000).toISOString(),
        selangor_warnings: [
          {
            title: "Thunderstorms Warning",
            detail: "Selangor (Petaling)",
            issuedAt: new Date(now - 120000).toISOString(),
            validFrom: new Date(now - 120000).toISOString(),
            validTo: new Date(now + 600000).toISOString(),
          },
        ],
      },
    ]);
  localStorage.setItem(
    "rescuflow:favourite-towns:warning-test",
    JSON.stringify(["Subang Jaya", "Kajang"]),
  );
  // Handles Warnings for this feature.
  function Warnings() {
    const { feed, favourites, retry } = useHomeWarningFeeds(
      "Klang",
      "warning-test",
      true,
    );
    return (
      <HomeWarnings
        area="Klang"
        currentFeed={feed}
        favourites={favourites}
        onRetry={retry}
      />
    );
  }
  try {
    render(
      <MemoryRouter>
        <Warnings />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByText("Thunderstorms Warning")).toBeVisible(),
    );
    const current = within(
      screen.getByRole("region", { name: "Current location warnings" }),
    );
    expect(current.getByText("No active official warnings.")).toBeVisible();
    const saved = within(
      screen.getByRole("region", { name: "Favourite location warnings" }),
    );
    expect(saved.getByText("Subang Jaya")).toBeVisible();
    expect(saved.getByText("Kajang")).toBeVisible();
    expect(load).toHaveBeenCalledTimes(1);
  } finally {
    load.mockRestore();
    localStorage.removeItem("rescuflow:favourite-towns:warning-test");
  }
});
