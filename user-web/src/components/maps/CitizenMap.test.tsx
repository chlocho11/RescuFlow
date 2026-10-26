import { act, render, screen, within } from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router";

import { describe, expect, it, vi } from "vitest";

import { CitizenMap } from "./CitizenMap";

import type { CitizenMapSource, CitizenMapRecord } from "./citizenMapData";



vi.mock("./GoogleBasemap", () => ({ GoogleBasemap: ({ items, onSelect }: { items: CitizenMapRecord[]; onSelect(id: string): void }) =>

  <div aria-label="Test map">{items.map(item => <button key={item.id} onClick={() => onSelect(item.id)}>Pin {item.title}</button>)}</div> }));

const records: CitizenMapRecord[] = [

  { id: "water", kind: "station", title: "Station SJ-01", position: { lat: 3.07, lng: 101.60 }, summary: "River level 4.20 m", meta: "JPS-style sample · Observed 07:30 MYT · Source delayed", status: "Stale", sample: true, fields: [{ label: "Level", value: "4.20 m" }] },

  { id: "warning", kind: "warning", title: "Heavy rain warning", position: { lat: 3.06, lng: 101.59 }, summary: "Rain around Subang Jaya", meta: "Sample source · Issued 08:45 MYT", status: "Warning", sample: true },

  { id: "case-one", kind: "case", title: "USJ 4", position: { lat: 3.06, lng: 101.59 }, summary: "4 people reported · Trapped by flood", meta: "Approved · Approximate area · Sample case", status: "High", sample: true, fields: [{ label: "Status", value: "Approved" }, { label: "Situation", value: "Trapped by flood" }, { label: "People reported", value: "4" }] },
  { id: "case-two", kind: "case", title: "USJ 6", position: { lat: 3.07, lng: 101.58 }, summary: "2 people reported", meta: "Assigned · Approximate area · Sample case", status: "Medium", sample: true, fields: [{ label: "Status", value: "Assigned" }] },

];

const source: CitizenMapSource = { load: async () => ({ records, status: "ready" }) };

async function open() {

  await act(async () => { render(<MemoryRouter><CitizenMap dataSource={source} /></MemoryRouter>); });

}

describe("Citizen map browsing", () => {

  it("keeps its sheet collapsed while multiple map layers change", async () => {

    await open();

    expect(screen.getByRole("region", { name: "Map information" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Layers" }));

    expect(screen.getByRole("checkbox", { name: "Water level" })).toBeChecked();
    expect(screen.queryByRole("button", { name: "View list" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("checkbox", { name: "Flood warnings" }));

    expect(screen.queryByRole("button", { name: "Pin Heavy rain warning" })).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Pin Station SJ-01" })).toBeInTheDocument();

    expect(screen.getByRole("region", { name: "Map information" })).toBeInTheDocument();

  });

  it("opens grouped list details and returns to the list without a delayed badge", async () => {

    await open();

    await userEvent.click(within(screen.getByRole("group", { name: "Information categories" })).getByRole("button", { name: "Water level" }));

    const sheet = screen.getByRole("region", { name: "Map information" });

    expect(within(sheet).getByText(/4.20 m · JPS-style sample/)).toBeInTheDocument();

    await userEvent.click(within(sheet).getByRole("button", { name: /Station SJ-01/ }));

    expect(within(sheet).getByRole("heading", { name: "Station SJ-01" })).toBeInTheDocument();

    expect(within(sheet).queryByText("Delayed", { exact: true })).not.toBeInTheDocument();

    expect(within(sheet).getByText(/Source delayed/)).toBeInTheDocument();

    await userEvent.click(within(sheet).getByRole("button", { name: "Back to list" }));

    expect(within(sheet).getByRole("heading", { name: "Water level" })).toBeInTheDocument();

  });

  it("opens details directly from a pin and preserves details when its layer is removed", async () => {

    await open();

    await userEvent.click(screen.getByRole("button", { name: "Pin Station SJ-01" }));

    expect(screen.getByRole("region", { name: "Map information" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Layers" }));

    await userEvent.click(screen.getByRole("checkbox", { name: "Water level" }));

    expect(screen.getByRole("region", { name: "Map information" })).toBeInTheDocument();

  });

  it("retains category lists after clearing layers and collapses through Escape", async () => {

    await open();

    await userEvent.click(screen.getByRole("button", { name: "Layers" }));

    await userEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.queryByRole("button", { name: /Pin / })).not.toBeInTheDocument();

    await userEvent.click(within(screen.getByRole("group", { name: "Information categories" })).getByRole("button", { name: "Flood warnings" }));

    expect(within(screen.getByRole("region", { name: "Map information" })).getByRole("button", { name: /Heavy rain warning/ })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Expand map information" })).toHaveAttribute("aria-expanded", "false");

  });

  it("shows public case cards with status and opens details without leaving the map", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Cases" }));
    const cards = screen.getByRole("region", { name: "Browse approved cases" });
    expect(within(cards).getByRole("heading", { name: "USJ 4" })).toBeInTheDocument();
    expect(within(cards).getByText("Approved", { exact: true })).toBeInTheDocument();
    expect(within(cards).getByText("Assigned", { exact: true })).toBeInTheDocument();
    expect(within(cards).getByText("High urgency")).toBeInTheDocument();
    await userEvent.click(within(cards).getByRole("button", { name: "View case in USJ 4" }));
    expect(screen.getByRole("button", { name: "Back to list" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back to list" }));
    expect(screen.getByRole("region", { name: "Browse approved cases" })).toBeInTheDocument();
  });

});


it("opens the observation requested by a page link", async () => {
  render(<MemoryRouter initialEntries={["/map?category=station&record=water"]}><CitizenMap dataSource={source} /></MemoryRouter>);
  expect(await screen.findByRole("heading", { name: "Station SJ-01" })).toBeInTheDocument();
});
