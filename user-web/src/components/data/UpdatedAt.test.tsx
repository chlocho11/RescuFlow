// Tests for Updated At.
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { UpdatedAt } from "./UpdatedAt";

it("shows one Malaysia-local update line with the actual date and year", () => {
  render(<UpdatedAt value="2026-11-24T03:00:00Z" />);
  expect(screen.getByText(/Last updated:/)).toBeVisible();
  expect(screen.getByText(/24 Nov 2026.*11:00 am MYT/)).toHaveAttribute(
    "dateTime",
    "2026-11-24T03:00:00.000Z",
  );
});
it("does not invent an update time for missing or invalid source timestamps", () => {
  const view = render(<UpdatedAt value={null} />);
  expect(screen.getByText(/Last updated: Unavailable/)).toBeVisible();
  view.rerender(<UpdatedAt value="invalid" />);
  expect(screen.getByText(/Last updated: Unavailable/)).toBeVisible();
});
it("keeps the required forecast credit accessible without a source-text paragraph", () => {
  render(<UpdatedAt value="2026-11-24T03:00:00Z" forecastCredit />);
  expect(
    screen.getByRole("link", { name: /Weather data by Open-Meteo.*CC BY 4.0/ }),
  ).toHaveAttribute("href", "https://open-meteo.com/");
  expect(screen.queryByText("Temperatures rounded")).toBeNull();
});
