// Tests for Alerts Access Routes.
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Outlet } from "react-router";
import { expect, it, vi } from "vitest";
import { UserShell } from "../../app/layouts/UserShell";

vi.mock("../../app/context", () => ({
  useSession: () => ({
    session: { uid: "route-check", role: "citizen" },
    clear: () => {},
    signOut: () => {},
  }),
}));
vi.mock("../../app/homeScroll", () => ({ useHomeScroll: () => {} }));
vi.mock("../../pages/citizen/CitizenRescueEventsProvider", () => ({
  CitizenRescueEventsProvider: ({ children }: { children: React.ReactNode }) =>
    children,
  useCitizenRescueEvents: () => undefined,
}));
vi.mock("../../pages/citizen/WeatherWarningNotice", () => ({
  WeatherWarningNotice: () => null,
}));
vi.mock("../../pages/volunteer/volunteerHomeData", () => ({
  volunteerHomeSource: { load: async () => ({ status: "unavailable" }) },
}));
vi.mock("../../lib/WeatherPushPreferenceSync", () => ({
  WeatherPushPreferenceSync: () => null,
}));
vi.mock("../../lib/weatherPreferenceSyncState", () => ({
  useWeatherSyncState: () => undefined,
  retryWeatherPreferenceSync: () => {},
}));
vi.mock("../ui", () => ({ Feedback: () => null }));
vi.mock("./BottomNavigation", () => ({ BottomNavigation: () => null }));
vi.mock("./SideNavigation", () => ({ SideNavigation: () => null }));

it.each([
  "/map",
  "/alarm",
  "/track",
  "/settings",
  "/preparedness",
  "/volunteer/map",
  "/volunteer/missions",
  "/volunteer/alarm",
])("keeps matching notification access on %s", (path) => {
  const volunteer = path.startsWith("/volunteer/");
  render(
    <MemoryRouter initialEntries={[path]}>
      <UserShell role={volunteer ? "volunteer" : "citizen"} />
      <Outlet />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Alerts" })).toHaveAttribute(
    "href",
    volunteer ? "/volunteer/alerts" : "/alerts",
  );
});
