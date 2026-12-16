// Tests for Volunteer Updates.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { VolunteerUpdates } from "./VolunteerUpdates";
const mocks = vi.hoisted(() => ({ read: vi.fn(), load: vi.fn() }));
vi.mock("../auth/onboardingService", () => ({
  readVolunteerApplicationStatus: mocks.read,
}));
vi.mock("./volunteerHomeData", () => ({
  volunteerHomeSource: { load: mocks.load },
}));

it("provides the pending application link without reading operational missions", async () => {
  mocks.read.mockResolvedValueOnce("pending");
  render(
    <MemoryRouter>
      <VolunteerUpdates uid="test" />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", {
      name: /Application status Under review/,
    }),
  ).toHaveAttribute("href", "/volunteer/account");
  expect(mocks.load).not.toHaveBeenCalled();
});
it("links an approved volunteer to confirmed assigned and available cases", async () => {
  mocks.read.mockResolvedValueOnce("approved");
  mocks.load.mockResolvedValueOnce({
    status: "ready",
    activeMission: {
      title: "Test rescue",
      status: "Assigned",
      reference: "test-id",
    },
    dashboard: { waiting: 2 },
  });
  render(
    <MemoryRouter>
      <VolunteerUpdates uid="test" />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: /Test rescue/ }),
  ).toHaveAttribute("href", "/volunteer/missions?tab=active&case=test-id");
  expect(screen.getByRole("link", { name: /2 waiting/ })).toHaveAttribute(
    "href",
    "/volunteer/map?view=cases",
  );
});
