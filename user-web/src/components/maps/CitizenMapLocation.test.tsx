// Tests for Citizen Map Location.
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CitizenMap } from "./CitizenMap";
import { homeAreas } from "../../pages/citizen/homeAreas";
import {
  saveForecastArea,
  selectedForecastArea,
} from "../../pages/citizen/selectedForecastArea";
import type { CitizenMapSource } from "./citizenMapData";
const lookup = vi.hoisted(() => ({ locate: vi.fn() }));
vi.mock("../../pages/citizen/locateForecastTown", () => ({
  locateForecastTown: lookup.locate,
}));
vi.mock("./GoogleBasemap", () => ({
  GoogleBasemap: ({ center }: { center?: { lat: number; lng: number } }) => (
    <output aria-label="Test map centre">{JSON.stringify(center)}</output>
  ),
}));
const source: CitizenMapSource = {
  load: async () => ({ records: [], status: "ready" }),
};
const position = {
  area: "Petaling Jaya",
  accuracy: 20,
  observedAt: "2026-11-21T09:00:00Z",
  point: { lat: 3.1, lng: 101.65 },
};
// Handles Current Path for this feature.
function CurrentPath() {
  const location = useLocation();
  return (
    <output aria-label="Current map URL">
      {location.pathname}
      {location.search}
    </output>
  );
}
// Handles open for this feature.
function open(path = "/map") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <CitizenMap dataSource={source} />
      <CurrentPath />
    </MemoryRouter>,
  );
}
beforeEach(() => {
  localStorage.clear();
  saveForecastArea("Klang");
  lookup.locate.mockReset();
  lookup.locate.mockResolvedValue(position);
});
afterEach(() => localStorage.clear());
it("opens the normal map at the saved town when no viewing area is provided", () => {
  open();
  expect(screen.getByLabelText("Test map centre")).toHaveTextContent(
    JSON.stringify(homeAreas.Klang),
  );
});
it("allows a read-only map area without changing the saved town, then follows a manual selection", async () => {
  open("/map?area=Petaling+Jaya");
  expect(screen.getByLabelText("Test map centre")).toHaveTextContent(
    JSON.stringify(homeAreas["Petaling Jaya"]),
  );
  expect(selectedForecastArea(null)).toBe("Klang");
  await act(async () => {
    saveForecastArea("Kajang");
  });
  expect(screen.getByLabelText("Current map URL")).toHaveTextContent(
    "area=Kajang",
  );
  expect(screen.getByLabelText("Test map centre")).toHaveTextContent(
    JSON.stringify(homeAreas.Kajang),
  );
});
it("uses a resolved GPS town as the saved selection and map URL while keeping the map at the GPS point", async () => {
  open("/map?category=station&record=old-record");
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  await waitFor(() => expect(selectedForecastArea(null)).toBe("Petaling Jaya"));
  await waitFor(() =>
    expect(screen.getByLabelText("Current map URL")).toHaveTextContent(
      "area=Petaling+Jaya",
    ),
  );
  expect(screen.getByLabelText("Current map URL")).not.toHaveTextContent(
    "record=",
  );
  expect(screen.getByLabelText("Test map centre")).toHaveTextContent(
    JSON.stringify(position.point),
  );
});
it("keeps the previous selection when location lookup fails", async () => {
  lookup.locate.mockRejectedValue(
    new Error("Location permission denied. Choose a town manually."),
  );
  open();
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  expect(
    await screen.findByText(
      "Location permission denied. Choose a town manually.",
    ),
  ).toBeVisible();
  expect(selectedForecastArea(null)).toBe("Klang");
});
it("does not apply an old GPS result after a newer manual town selection", async () => {
  let resolve!: (value: typeof position) => void;
  lookup.locate.mockImplementation(
    () =>
      new Promise<typeof position>((done) => {
        resolve = done;
      }),
  );
  open();
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  await act(async () => {
    saveForecastArea("Kajang");
  });
  await act(async () => {
    resolve(position);
  });
  expect(selectedForecastArea(null)).toBe("Kajang");
  expect(screen.getByLabelText("Current map URL")).not.toHaveTextContent(
    "Petaling",
  );
});
it("also cancels pending GPS when the user explicitly reselects the same town", async () => {
  let resolve!: (value: typeof position) => void;
  lookup.locate.mockImplementation(
    () =>
      new Promise<typeof position>((done) => {
        resolve = done;
      }),
  );
  open();
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  await act(async () => {
    saveForecastArea("Klang");
  });
  await act(async () => {
    resolve(position);
  });
  expect(selectedForecastArea(null)).toBe("Klang");
  expect(screen.getByLabelText("Current map URL")).not.toHaveTextContent(
    "Petaling",
  );
});
it("ignores a location response after leaving the map", async () => {
  let resolve!: (value: typeof position) => void;
  lookup.locate.mockImplementation(
    () =>
      new Promise<typeof position>((done) => {
        resolve = done;
      }),
  );
  const view = open();
  fireEvent.click(screen.getByRole("button", { name: "Use my location" }));
  view.unmount();
  await act(async () => {
    resolve(position);
  });
  expect(selectedForecastArea(null)).toBe("Klang");
});
