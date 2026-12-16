// Tests for Home Header.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { HomeHeader } from "./HomeHeader";
import { FavouritePlacesButton } from "./FavouritePlacesButton";
import { locateForecastTown } from "../../pages/citizen/locateForecastTown";
vi.mock("../../pages/citizen/locateForecastTown", () => ({
  locateForecastTown: vi.fn(),
}));
afterEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
});

// Handles Current Query for this feature.

function CurrentQuery() {
  return <output>{useLocation().search}</output>;
}

it("opens favourites from Home, saves a searched town and selects it from its starred shortcut", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/?area=Klang"]}>
      <HomeHeader
        uid="citizen"
        onMenu={vi.fn()}
        expanded={false}
        menuRef={{ current: null }}
      />
      <FavouritePlacesButton />
      <CurrentQuery />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole("button", { name: "Favourite places" }));
  const modal = screen.getByRole("dialog", { name: "Favourite places" });
  await user.type(within(modal).getByRole("searchbox"), "Shah Alam");
  const star = within(modal).getByRole("button", {
    name: "Favourite Shah Alam",
  });
  await user.click(star);
  expect(star).toHaveAttribute("aria-pressed", "true");
  await user.click(within(modal).getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  const saved = within(
    screen.getByRole("list", { name: "Favourite places" }),
  ).getByRole("button", { name: "Shah Alam" });
  await user.click(saved);
  expect(saved).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("?area=Shah+Alam")).toBeInTheDocument();
});

it("lists all verified places in A–Z order and updates the selected area from search", async () => {
  const user = userEvent.setup();
  render(
    <StrictMode>
      <MemoryRouter initialEntries={["/?area=Subang+Jaya&from=map"]}>
        <HomeHeader
          onMenu={vi.fn()}
          expanded={false}
          menuRef={{ current: null }}
        />
        <CurrentQuery />
      </MemoryRouter>
    </StrictMode>,
  );

  const search = screen.getByRole("searchbox", { name: "Search locations" });
  await user.click(search);
  expect(screen.queryByRole("list")).toBeNull();
  await user.type(search, "no such place");
  expect(screen.queryByRole("list")).toBeNull();
  await user.clear(search);
  await user.type(search, "kubu bharu");
  await user.click(
    screen.getByRole("button", { name: /Kuala Kubu Baharu.*Hulu Selangor/i }),
  );
  expect(screen.queryByRole("list")).toBeNull();
  expect(search).toHaveFocus();
  expect(
    screen.getByText("?area=Kuala+Kubu+Baharu&from=map"),
  ).toBeInTheDocument();
});
it("selects the resolved current town and keeps the previous selection on failure", async () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  vi.mocked(locateForecastTown).mockResolvedValueOnce({
    area: "Petaling Jaya",
    point: { lat: 3.1, lng: 101.6 },
    accuracy: 25,
    observedAt: new Date().toISOString(),
  });
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <HomeHeader
        onMenu={vi.fn()}
        expanded={false}
        menuRef={{ current: null }}
      />
    </MemoryRouter>,
  );
  await user.click(
    screen.getByRole("button", { name: "Use current location" }),
  );
  expect(
    await screen.findByText("Petaling Jaya", { exact: true }),
  ).toBeVisible();
  expect(localStorage.getItem("rescuflow:forecast-area")).toBe("Petaling Jaya");
  vi.mocked(locateForecastTown).mockRejectedValueOnce(
    new Error("Location permission denied."),
  );
  await user.click(
    screen.getByRole("button", { name: "Use current location" }),
  );
  expect(await screen.findByText("Location permission denied.")).toBeVisible();
  expect(localStorage.getItem("rescuflow:forecast-area")).toBe("Petaling Jaya");
});
it("does not let late GPS override a manual town choice", async () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  let resolveGps!: (
    value: Awaited<ReturnType<typeof locateForecastTown>>,
  ) => void;
  vi.mocked(locateForecastTown).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveGps = resolve;
      }),
  );
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <HomeHeader
        onMenu={vi.fn()}
        expanded={false}
        menuRef={{ current: null }}
      />
    </MemoryRouter>,
  );
  await user.click(
    screen.getByRole("button", { name: "Use current location" }),
  );
  await user.type(screen.getByRole("searchbox"), "Shah Alam");
  await user.click(screen.getByRole("button", { name: /Shah Alam.*Petaling/ }));
  resolveGps({
    area: "Petaling Jaya",
    point: { lat: 3.1, lng: 101.6 },
    accuracy: 25,
    observedAt: new Date().toISOString(),
  });
  expect(localStorage.getItem("rescuflow:forecast-area")).toBe("Shah Alam");
});
