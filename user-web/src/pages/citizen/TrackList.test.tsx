// Tests for Track List.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { TrackList } from "./TrackList";
import type { TrackingRecord } from "./trackingData";
const original = {
  people: 2,
  emergency: "Evacuation help",
  waterLevel: "Not sure",
  description: "Help leaving",
  extraHelp: [],
};
const records: TrackingRecord[] = [
  {
    reference: "active",
    title: "Active example",
    area: "Example area",
    submittedAt: "2026-10-25T00:00:00Z",
    status: "Approved",
    original,
    history: [],
  },
  {
    reference: "closed",
    title: "Completed example",
    area: "Example area",
    submittedAt: "2026-10-25T00:00:00Z",
    status: "Completed",
    original,
    history: [],
  },
];
it("filters history without hiding active requests and opens the selected record", async () => {
  const onOpen = vi.fn();
  render(
    <MemoryRouter>
      <TrackList records={records} onOpen={onOpen} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Active" }));
  expect(screen.queryByText("Completed example")).not.toBeInTheDocument();
  expect(screen.getByText("Awaiting Volunteer")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /Active example/ }));
  expect(onOpen).toHaveBeenCalledWith(records[0]);
  await userEvent.click(screen.getByRole("button", { name: "Rejected" }));
  expect(screen.getByRole("button", { name: "Rejected" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.queryByText("No matching requests")).toBeNull();
  expect(screen.queryByRole("link", { name: "Request rescue" })).toBeNull();
});
