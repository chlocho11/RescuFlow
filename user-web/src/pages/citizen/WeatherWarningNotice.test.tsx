// Tests for Weather Warning Notice.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WeatherWarningNotice } from "./WeatherWarningNotice";
const weather = vi.hoisted(() => ({ status: "ready", read: vi.fn() }));
const warning = {
  id: "TEST ONLY-warning",
  title: "TEST ONLY thunderstorm",
  validTo: "2026-11-21T18:00:00+08:00",
};
vi.mock("./useOfficialWeatherWarnings", () => ({
  useOfficialWeatherWarnings: (area?: string) => {
    weather.read(area);
    return { feed: { status: weather.status, entries: [warning] } };
  },
}));
beforeEach(() => {
  weather.status = "ready";
  weather.read.mockClear();
  localStorage.clear();
  localStorage.setItem("rescuflow:forecast-area", "Klang");
});
afterEach(() => vi.useRealTimers());
it("shows an in-frame notice and remembers dismissal for the selected town and account", () => {
  vi.useFakeTimers();
  const first = render(
    <MemoryRouter>
      <WeatherWarningNotice uid="test-user" area="Klang" />
    </MemoryRouter>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Klang");
  expect(screen.getByRole("link", { name: /View warning/ })).toHaveAttribute(
    "href",
    "/alerts?area=Klang",
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Dismiss weather notification" }),
  );
  act(() => vi.advanceTimersByTime(220));
  expect(screen.queryByRole("alert")).toBeNull();
  first.unmount();
  render(
    <MemoryRouter>
      <WeatherWarningNotice uid="test-user" area="Klang" />
    </MemoryRouter>,
  );
  expect(screen.queryByRole("alert")).toBeNull();
});
it("closes after five seconds without marking the warning as read", () => {
  vi.useFakeTimers();
  render(
    <MemoryRouter>
      <WeatherWarningNotice uid="test-user" area="Klang" />
    </MemoryRouter>,
  );
  act(() => vi.advanceTimersByTime(4999));
  expect(screen.getByRole("alert")).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByRole("alert").closest("aside")).toHaveAttribute(
    "data-closing",
    "true",
  );
  act(() => vi.advanceTimersByTime(220));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(
    localStorage.getItem("rescuflow:weather-read:test-user:Klang"),
  ).toBeNull();
});
it("does not show a second notice while reading Alerts", () => {
  render(
    <MemoryRouter initialEntries={["/alerts"]}>
      <WeatherWarningNotice uid="test-user" area="Klang" />
    </MemoryRouter>,
  );
  expect(screen.queryByRole("alert")).toBeNull();
});
it("does not acknowledge Klang while browsing another town warning", () => {
  render(
    <MemoryRouter initialEntries={["/alerts?area=Petaling%20Jaya"]}>
      <WeatherWarningNotice uid="test-user" area="Klang" />
    </MemoryRouter>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Klang");
  expect(
    localStorage.getItem("rescuflow:weather-read:test-user:Klang"),
  ).toBeNull();
});

it("shows public warnings for a guest on Map without requesting browser push", () => {
  const requestPermission = vi.fn();
  vi.stubGlobal("Notification", { requestPermission });
  render(<MemoryRouter initialEntries={["/map"]}><WeatherWarningNotice area="Klang" /></MemoryRouter>);
  expect(weather.read).toHaveBeenCalledWith("Klang");
  expect(screen.getByRole("alert")).toHaveTextContent("Klang");
  expect(requestPermission).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});
it("keeps guest dismissal separate from signed-in accounts and other towns", () => {
  vi.useFakeTimers();
  const guest = render(<MemoryRouter><WeatherWarningNotice area="Klang" /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Dismiss weather notification" }));
  act(() => vi.advanceTimersByTime(220));
  guest.unmount();
  const returning = render(<MemoryRouter><WeatherWarningNotice area="Klang" /></MemoryRouter>);
  expect(screen.queryByRole("alert")).toBeNull();
  returning.unmount();
  const account = render(<MemoryRouter><WeatherWarningNotice uid="test-user" area="Klang" /></MemoryRouter>);
  expect(screen.getByRole("alert")).toBeVisible();
  account.unmount();
  render(<MemoryRouter><WeatherWarningNotice area="Petaling Jaya" /></MemoryRouter>);
  expect(screen.getByRole("alert")).toHaveTextContent("Petaling Jaya");
});
it.each(["stale", "unavailable"])("does not show a guest popup for %s warnings", (status) => {
  weather.status = status;
  render(<MemoryRouter><WeatherWarningNotice area="Klang" /></MemoryRouter>);
  expect(screen.queryByRole("alert")).toBeNull();
});
it("marks a guest warning read when opening its Alerts page", () => {
  render(<MemoryRouter initialEntries={["/alerts?area=Klang"]}><WeatherWarningNotice area="Klang" /></MemoryRouter>);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(JSON.parse(localStorage.getItem("rescuflow:weather-read:guest:Klang")!)).toEqual([warning.id]);
});
