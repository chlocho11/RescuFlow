import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { SosLocation } from "./SosLocation";
import type { RescueLocation } from "./sosModel";
vi.mock("../../components/maps/GoogleBasemap", () => ({ GoogleBasemap: ({ onPickPosition }: { onPickPosition?: (p: { lat: number; lng: number }) => void }) => <button type="button" onClick={() => onPickPosition?.({ lat: 3.05, lng: 101.59 })}>Choose map point</button> }));
function Example() { const [value, onChange] = useState<RescueLocation>({ address: "", confirmed: false }); return <SosLocation value={value} onChange={onChange} />; }
it("requests GPS only on action and keeps manual selection after permission denial", async () => {
  const getCurrentPosition = vi.fn((_success, failure) => failure({ code: 1 }));
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition } });
  render(<Example />);
  expect(getCurrentPosition).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Use my location" }));
  expect(screen.getByRole("status")).toHaveTextContent("denied");
  await userEvent.click(screen.getByRole("button", { name: "Set manually" }));
  await userEvent.type(screen.getByLabelText("Latitude"), "3.05");
  await userEvent.type(screen.getByLabelText("Longitude"), "101.59");
  await userEvent.click(screen.getByRole("button", { name: "Confirm location" }));
  expect(screen.getByRole("checkbox", { name: "I confirm this location is correct." })).toBeChecked();
});
it("invalidates confirmation whenever the map location changes", async () => {
  render(<Example />);
  await userEvent.click(screen.getByRole("button", { name: "Choose map point" }));
  await userEvent.click(screen.getByRole("checkbox", { name: "I confirm this location is correct." }));
  await userEvent.click(screen.getByRole("button", { name: "Choose map point" }));
  expect(screen.getByRole("checkbox", { name: "I confirm this location is correct." })).not.toBeChecked();
});

it("requires confirmation again when the rescue address changes", async () => {
  render(<Example />);
  await userEvent.click(screen.getByRole("button", { name: "Choose map point" }));
  await userEvent.click(screen.getByRole("checkbox", { name: "I confirm this location is correct." }));
  await userEvent.type(screen.getByLabelText("Rescue address or landmark (optional)"), "Different landmark");
  expect(screen.getByRole("checkbox", { name: "I confirm this location is correct." })).not.toBeChecked();
});
