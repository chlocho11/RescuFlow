import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { FloodHome } from "./FloodHome";
vi.mock("../../app/context", () => ({ useSession: () => ({ session: null }) }));
vi.mock("../../components/maps/GoogleBasemap", () => ({ GoogleBasemap: () => <div>Shared map</div> }));
it("uses the same awareness content and changes only the role-specific slots", async () => {
  render(<MemoryRouter initialEntries={["/volunteer/home"]}><FloodHome variant="volunteer" controls={<div>Availability control</div>} primaryShortcut={<button>Active mission</button>} dataSource={{ load: async () => ({ awareness: { status: "ready", advisory: { title: "Flood warning", detail: "Example warning", source: "Test source", observedAt: null, fetchedAt: null, alertId: "w-1" }, rainfall: { label: "32 mm", detail: "One hour", source: "Test source", observedAt: null, fetchedAt: null } }, request: { status: "empty" } }) }} /></MemoryRouter>);
  expect(await screen.findByText("32 mm")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Flood warning" })).toBeInTheDocument();
  expect(screen.getByText("Availability control")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Active mission" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Request rescue" })).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Your rescue request" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Map" })).toHaveAttribute("href", expect.stringContaining("/volunteer/map?"));
  expect(screen.getByRole("link", { name: "Favourite places" })).toHaveAttribute("href", "/volunteer/settings#town-preferences");
});
