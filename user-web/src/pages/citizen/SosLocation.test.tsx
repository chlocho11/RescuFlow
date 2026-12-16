// Tests for Sos Location.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { SosLocation } from "./SosLocation";
import type { RescueLocation } from "./sosModel";
const lookup = { search: vi.fn(), reverse: vi.fn() };
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: ({
    onPickPosition,
  }: {
    onPickPosition?: (p: { lat: number; lng: number }) => void;
  }) => (
    <button
      type="button"
      onClick={() => onPickPosition?.({ lat: 3.05, lng: 101.59 })}
    >
      Choose map point
    </button>
  ),
}));
// Handles Example for this feature.
function Example() {
  const [value, onChange] = useState<RescueLocation>({
    address: "",
    confirmed: false,
  });
  return (
    <MemoryRouter>
      <SosLocation value={value} onChange={onChange} lookup={lookup} />
    </MemoryRouter>
  );
}
it("opens a full-page searchable picker and confirms the returned place", async () => {
  lookup.search.mockResolvedValue([
    {
      address: "Sunway University, Bandar Sunway",
      point: { lat: 3.068, lng: 101.603 },
    },
  ]);
  render(<Example />);
  await userEvent.click(screen.getByRole("button", { name: "Set manually" }));
  const picker = screen.getByRole("dialog", { name: "Rescue location" });
  expect(within(picker).queryByLabelText("Latitude")).not.toBeInTheDocument();
  await userEvent.type(
    within(picker).getByLabelText("Search address or place"),
    "Sunway University",
  );
  await userEvent.click(
    within(picker).getByRole("button", { name: "Search places" }),
  );
  expect(
    await within(picker).findByText("Sunway University, Bandar Sunway"),
  ).toBeInTheDocument();
  await userEvent.click(
    within(picker).getByRole("button", { name: "Confirm location" }),
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", {
      name: "I confirm this location is correct.",
    }),
  ).toBeChecked();
});
it("keeps manual pin placement available if address search fails", async () => {
  lookup.search.mockRejectedValue(new Error("Address search unavailable"));
  lookup.reverse.mockResolvedValue({
    address: "Selected Sunway point",
    point: { lat: 1, lng: 100 },
  });
  render(<Example />);
  await userEvent.click(screen.getByRole("button", { name: "Set manually" }));
  const picker = screen.getByRole("dialog", { name: "Rescue location" });
  await userEvent.type(
    within(picker).getByLabelText("Search address or place"),
    "Example",
  );
  await userEvent.click(
    within(picker).getByRole("button", { name: "Search places" }),
  );
  expect(await within(picker).findByRole("alert")).toHaveTextContent(
    "unavailable",
  );
  await userEvent.click(
    within(picker).getByRole("button", { name: "Choose map point" }),
  );
  expect(
    await within(picker).findByText("Selected Sunway point"),
  ).toBeInTheDocument();
  expect(within(picker).getByText("3.05000, 101.59000")).toBeInTheDocument();
  await userEvent.click(
    within(picker).getByRole("button", { name: "Confirm location" }),
  );
  await userEvent.type(
    screen.getByLabelText("Rescue address or landmark (optional)"),
    " New landmark",
  );
  expect(
    screen.getByRole("checkbox", {
      name: "I confirm this location is correct.",
    }),
  ).not.toBeChecked();
});
it("does not request device location on mount", async () => {
  const getCurrentPosition = vi.fn((_success, failure) => failure({ code: 1 }));
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition },
  });
  render(<Example />);
  expect(getCurrentPosition).not.toHaveBeenCalled();
  await userEvent.click(
    screen.getByRole("button", { name: "Use my location" }),
  );
  expect(await screen.findByRole("status")).toHaveTextContent("denied");
});
