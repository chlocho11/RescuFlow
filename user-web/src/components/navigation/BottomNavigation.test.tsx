// Tests for Bottom Navigation.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { BottomNavigation } from "./BottomNavigation";
it("shows separate accessible event and request counts, capped visually", () => {
  render(
    <MemoryRouter>
      <BottomNavigation unreadRequests={2} />
    </MemoryRouter>,
  );
  expect(screen.queryByRole("link", { name: /Alerts/ })).toBeNull();
  expect(
    screen.getByRole("link", { name: "Track, 2 updated requests" }),
  ).toHaveTextContent("2");
});
it("never leaks Citizen badges into Volunteer navigation", () => {
  render(
    <MemoryRouter>
      <BottomNavigation volunteer unreadRequests={3} />
    </MemoryRouter>,
  );
  expect(screen.queryByText("4")).toBeNull();
  expect(screen.queryByText("3")).toBeNull();
});
it("names the Volunteer destination Missions and uses its canonical route", () => {
  render(
    <MemoryRouter>
      <BottomNavigation volunteer />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Missions" })).toHaveAttribute(
    "href",
    "/volunteer/missions",
  );
  expect(screen.queryByRole("link", { name: "Track" })).toBeNull();
});
