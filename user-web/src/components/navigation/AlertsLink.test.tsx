// Tests for Alerts Link.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { AlertsLink } from "./AlertsLink";

it("provides labelled access to the matching role alerts with an unread badge", () => {
  render(
    <MemoryRouter initialEntries={["/volunteer/missions"]}>
      <AlertsLink to="/volunteer/alerts" unread={3} />
    </MemoryRouter>,
  );
  expect(
    screen.getByRole("link", { name: "Alerts, 3 unread updates" }),
  ).toHaveAttribute("href", "/volunteer/alerts");
  expect(screen.getByText("3")).toHaveAttribute("aria-hidden", "true");
});

it("keeps public alerts accessible without an unread badge and caps large counts", () => {
  const view = render(
    <MemoryRouter>
      <AlertsLink to="/alerts" />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Alerts" })).toHaveAttribute(
    "href",
    "/alerts",
  );
  expect(document.querySelector(".rf-nav-badge")).toBeNull();
  view.rerender(
    <MemoryRouter>
      <AlertsLink to="/alerts" unread={120} />
    </MemoryRouter>,
  );
  expect(screen.getByText("99+")).toBeInTheDocument();
});
