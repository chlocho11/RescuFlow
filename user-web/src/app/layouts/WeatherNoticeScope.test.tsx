// Tests for Weather Notice Scope.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { UserShell } from "./UserShell";
import { publishWeatherSyncState } from "../../lib/weatherPreferenceSyncState";
vi.mock("../context", () => ({
  useSession: () => ({
    session: { uid: "TEST-ONLY-citizen" },
    clear: () => {},
    signOut: () => {},
  }),
}));
vi.mock("../../components/ui", () => ({ Feedback: () => null }));
vi.mock("../../components/navigation/BottomNavigation", () => ({
  BottomNavigation: () => null,
}));
vi.mock("../../lib/WeatherPushPreferenceSync", () => ({
  WeatherPushPreferenceSync: ({ area }: { area: string }) => (
    <span>Push town: {area}</span>
  ),
}));
vi.mock("../../pages/citizen/WeatherWarningNotice", () => ({
  WeatherWarningNotice: ({ area }: { area: string }) => (
    <span>Notice town: {area}</span>
  ),
}));
afterEach(() => {
  localStorage.clear();
  publishWeatherSyncState();
});
it("keeps saved Klang notifications when opening a nearby PJ warning URL", () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  render(
    <MemoryRouter initialEntries={["/alerts?area=Petaling%20Jaya"]}>
      <UserShell />
    </MemoryRouter>,
  );
  expect(screen.getByText("Push town: Klang")).toBeVisible();
  expect(screen.getByText("Notice town: Klang")).toBeVisible();
});
it("shows a scoped pending/failure notice and retries without changing the selected town", () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  const retry = vi.fn();
  window.addEventListener("rescuflow:weather-preference-retry", retry);
  render(
    <MemoryRouter>
      <UserShell />
    </MemoryRouter>,
  );
  act(() =>
    publishWeatherSyncState({
      uid: "TEST-ONLY-citizen",
      area: "Klang",
      status: "saving",
    }),
  );
  expect(
    screen.getByText("Saving weather notification town: Klang…"),
  ).toBeVisible();
  act(() =>
    publishWeatherSyncState({
      uid: "TEST-ONLY-citizen",
      area: "Klang",
      status: "failed",
      confirmedArea: "Kajang",
    }),
  );
  expect(
    screen.getByText(/Weather notification town could not be saved/),
  ).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Retry notification town" }),
  );
  expect(retry).toHaveBeenCalledOnce();
  act(() =>
    publishWeatherSyncState({
      uid: "another-account",
      area: "Klang",
      status: "failed",
    }),
  );
  expect(
    screen.queryByRole("button", { name: "Retry notification town" }),
  ).toBeNull();
  window.removeEventListener("rescuflow:weather-preference-retry", retry);
});
