// Tests for Volunteer Map.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { VolunteerMap } from "./VolunteerMap";

vi.mock("../../components/maps/MapView", () => ({
  MapView: () => <div>Flood layers</div>,
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Area basemap</div>,
}));
vi.mock("./VolunteerCasesMap", () => ({
  VolunteerCasesMap: () => (
    <section aria-label="Rescue cases">
      <div>Area basemap</div>
      <p>No available or ongoing cases.</p>
    </section>
  ),
}));

it("keeps an area map visible when the Volunteer cases queue is empty", async () => {
  render(
    <MemoryRouter initialEntries={["/volunteer/map?area=Klang"]}>
      <VolunteerMap />
    </MemoryRouter>,
  );
  expect(screen.getByText("Flood layers")).toBeVisible();
  await userEvent.click(screen.getByRole("link", { name: "Cases" }));
  expect(screen.getByRole("link", { name: "Cases" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(screen.getByText("Area basemap")).toBeVisible();
  expect(
    screen.getByRole("region", { name: "Rescue cases" }),
  ).toHaveTextContent("No available or ongoing cases.");
  expect(screen.getByRole("link", { name: "Flood" })).toHaveAttribute(
    "href",
    "/volunteer/map?area=Klang",
  );
});
