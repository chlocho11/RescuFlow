// Tests for Volunteer Home.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import type { VolunteerHomeSnapshot } from "./volunteerHomeData";
import { VolunteerHome } from "./VolunteerHome";
import { saveForecastArea } from "../citizen/selectedForecastArea";
const identity = vi.hoisted(() => ({ uid: "user-a" }));
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: identity.uid } }),
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Shared map</div>,
}));
vi.mock("../../components/maps/MapView", () => ({
  MapView: () => <div>Old map</div>,
}));
vi.mock("../citizen/LocationForecast", () => ({
  LocationForecastPanel: () => (
    <section aria-label="Rainfall forecast">
      <h2>Rainfall forecast</h2>
    </section>
  ),
}));
vi.mock("../citizen/NearbyTownReadings", () => ({
  useTownObservations: () => undefined,
}));
const weather = {
  load: async () => ({
    awareness: { status: "unavailable" as const },
    request: { status: "unavailable" as const },
  }),
};
it("orders dashboard, available cases and quick actions before forecast without Citizen SOS shortcuts", async () => {
  const source = {
    load: async () => ({
      status: "ready" as const,
      available: true,
      activeMission: null,
      dashboard: {
        waiting: 1,
        ongoing: 0,
        completed: 0,
        cases: [
          { reference: "TEST-CASE", emergency: "Evacuation help", people: 2 },
        ],
      },
    }),
    setAvailability: vi.fn(),
  };
  render(
    <MemoryRouter initialEntries={["/volunteer/home"]}>
      <VolunteerHome dataSource={source} awarenessSource={weather} />
    </MemoryRouter>,
  );
  await screen.findByText("Evacuation help");
  const summary = screen.getByRole("link", { name: "Waiting" });
  const available = screen.getByRole("heading", { name: "Available Cases" });
  const quick = screen.getByRole("heading", { name: "Quick Actions" });
  const forecast = screen.getByRole("heading", { name: "Rainfall forecast" });
  for (const [earlier, later] of [
    [summary, available],
    [available, quick],
    [quick, forecast],
  ]) {
    expect(
      earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  }
  expect(screen.queryByRole("link", { name: "Request rescue" })).toBeNull();
  expect(screen.getByRole("link", { name: /Evacuation help/ })).toHaveAttribute(
    "href",
    "/volunteer/missions?tab=available&case=TEST-CASE",
  );
  expect(screen.getByRole("link", { name: /My Missions/ })).toHaveAttribute(
    "href",
    "/volunteer/missions?tab=active",
  );
  expect(
    screen.getByRole("button", { name: "Favourite places" }),
  ).toHaveAttribute("aria-haspopup", "dialog");
  expect(screen.queryByRole("heading", { name: "Nearby updates" })).toBeNull();
  expect(
    screen.getByRole("switch", { name: "Available for missions" }),
  ).toBeEnabled();
});
it("does not change availability when the service rejects the command", async () => {
  const source = {
    load: vi.fn().mockResolvedValue({
      status: "ready",
      available: true,
      activeMission: null,
    }),
    setAvailability: vi
      .fn()
      .mockRejectedValue(new Error("Could not save availability")),
  };
  render(
    <MemoryRouter>
      <VolunteerHome dataSource={source} awarenessSource={weather} />
    </MemoryRouter>,
  );
  const control = await screen.findByRole("switch", {
    name: "Available for missions",
  });
  await userEvent.click(control);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not save availability",
  );
  expect(control).toBeChecked();
  expect(source.setAvailability).toHaveBeenCalledWith(
    false,
    expect.objectContaining({ actorUid: "user-a" }),
  );
  expect(screen.queryByText("Old sample")).not.toBeInTheDocument();
});
it("does not infer availability or an active mission without a connected source", async () => {
  render(
    <MemoryRouter>
      <VolunteerHome awarenessSource={weather} />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("Mission information unavailable."),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("switch", { name: "Available for missions" }),
  ).toBeDisabled();
});
it("waits for acknowledgement before changing availability", async () => {
  let finish!: (value: { available: boolean }) => void;
  const source = {
    load: async () => ({
      status: "ready" as const,
      available: true,
      activeMission: null,
    }),
    setAvailability: vi.fn(
      () =>
        new Promise<{ available: boolean }>((resolve) => {
          finish = resolve;
        }),
    ),
  };
  render(
    <MemoryRouter>
      <VolunteerHome dataSource={source} awarenessSource={weather} />
    </MemoryRouter>,
  );
  const control = await screen.findByRole("switch", {
    name: "Available for missions",
  });
  await userEvent.click(control);
  expect(control).toBeChecked();
  expect(control).toBeDisabled();
  await act(async () => finish({ available: false }));
  expect(control).not.toBeChecked();
  expect(control).toBeEnabled();
});
it("opens a compact mission panel without embedding another map", async () => {
  const source = {
    load: async () => ({
      status: "ready" as const,
      available: false,
      activeMission: {
        reference: "OWN-1",
        title: "Evacuation help",
        area: "USJ",
        people: 3,
        status: "En route" as const,
        history: [
          { label: "Assigned", at: "2026-10-26T02:00:00Z" },
          { label: "En route", at: "2026-10-26T02:10:00Z" },
        ],
      },
    }),
    setAvailability: vi.fn(),
  };
  render(
    <MemoryRouter>
      <VolunteerHome dataSource={source} awarenessSource={weather} />
    </MemoryRouter>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: /active mission/i }),
  );
  const panel = screen.getByRole("dialog", { name: "Active mission" });
  expect(panel).toHaveTextContent("OWN-1");
  expect(panel).toHaveTextContent("USJ");
  expect(panel.querySelector(".home-map-preview")).toBeNull();
  await userEvent.click(
    screen.getByRole("button", { name: "Close active mission" }),
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("discards private mission data when the authenticated identity changes", async () => {
  identity.uid = "first";
  let finish!: (value: VolunteerHomeSnapshot) => void;
  const source = {
    load: vi.fn(
      () =>
        new Promise<VolunteerHomeSnapshot>((resolve) => {
          finish = resolve;
        }),
    ),
    setAvailability: vi.fn(),
  };
  const { rerender } = render(
    <MemoryRouter>
      <VolunteerHome dataSource={source} awarenessSource={weather} />
    </MemoryRouter>,
  );
  const first = finish;
  identity.uid = "second";
  rerender(
    <MemoryRouter>
      <VolunteerHome dataSource={source} awarenessSource={weather} />
    </MemoryRouter>,
  );
  await act(async () =>
    first({
      status: "ready",
      available: true,
      activeMission: {
        reference: "PRIVATE-FIRST",
        title: "Private old mission",
        area: "Old",
        people: 1,
        status: "Assigned",
        history: [],
      },
    }),
  );
  expect(screen.queryByText("Private old mission")).not.toBeInTheDocument();
  identity.uid = "user-a";
});
it("uses the saved town for live map even when the URL contains an old area", async () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  const source = {
    load: async () => ({
      status: "ready" as const,
      available: false,
      activeMission: null,
    }),
    setAvailability: vi.fn(),
  };
  const view = render(
    <MemoryRouter initialEntries={["/volunteer/home?area=Subang+Jaya"]}>
      <VolunteerHome dataSource={source} awarenessSource={weather} />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: /View live map/ })).toHaveAttribute(
    "href",
    "/volunteer/map?area=Klang",
  );
  await act(async () => {
    saveForecastArea("Petaling Jaya");
  });
  expect(screen.getByRole("link", { name: /View live map/ })).toHaveAttribute(
    "href",
    "/volunteer/map?area=Petaling+Jaya",
  );
  view.unmount();
  localStorage.clear();
});
