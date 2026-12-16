// Tests for Weather Warning Notice.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WeatherWarningNotice } from "./WeatherWarningNotice";
const warning = {
  id: "TEST ONLY-warning",
  title: "TEST ONLY thunderstorm",
  validTo: "2026-11-21T18:00:00+08:00",
};
vi.mock("./useOfficialWeatherWarnings", () => ({
  useOfficialWeatherWarnings: () => ({
    feed: { status: "ready", entries: [warning] },
  }),
}));
beforeEach(() => {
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
