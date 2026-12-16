// Tests for Citizen Push Settings.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { CitizenPushSettings } from "./CitizenPushSettings";
import { WeatherPushPreferenceSync } from "../../lib/WeatherPushPreferenceSync";
import { publishWeatherSyncState } from "../../lib/weatherPreferenceSyncState";
const push = vi.hoisted(() => ({
  enabled: vi.fn(async () => true),
  enable: vi.fn(async () => {}),
  disable: vi.fn(async () => {}),
  sync: vi.fn(async () => true),
}));
const selection = vi.hoisted(() => ({ area: "Kajang" }));
vi.mock("../../lib/citizenPush", () => ({
  citizenPushConfigured: true,
  citizenPushEnabled: push.enabled,
  enableCitizenPush: push.enable,
  disableCitizenPush: push.disable,
  supportsCitizenPush: () => true,
  syncCitizenWeatherArea: push.sync,
}));
vi.mock("../citizen/selectedForecastArea", () => ({
  useSelectedForecastArea: () => selection.area,
  saveForecastArea: vi.fn(),
}));
afterEach(() => {
  publishWeatherSyncState();
  vi.restoreAllMocks();
});
it("shows selected town separately from the last confirmed notification town and offers retry", async () => {
  publishWeatherSyncState({
    uid: "citizen",
    area: "Kajang",
    status: "failed",
    confirmedArea: "Klang",
  });
  const retry = vi.fn();
  window.addEventListener("rescuflow:weather-preference-retry", retry);
  render(<CitizenPushSettings uid="citizen" />);
  expect(screen.getByText(/Selected town: Kajang/)).toBeInTheDocument();
  expect(
    screen.getByText(/Notification town could not be saved/),
  ).toBeInTheDocument();
  expect(screen.getByText(/Last confirmed town: Klang/)).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "Retry notification town" }),
  );
  expect(retry).toHaveBeenCalledOnce();
  window.removeEventListener("rescuflow:weather-preference-retry", retry);
});
it("renders saving, confirmed and disabled status without stale account status", async () => {
  const { rerender } = render(<CitizenPushSettings uid="citizen" />);
  act(() =>
    publishWeatherSyncState({
      uid: "citizen",
      area: "Kajang",
      status: "saving",
    }),
  );
  expect(screen.getByText(/Saving notification town/)).toBeInTheDocument();
  act(() =>
    publishWeatherSyncState({
      uid: "citizen",
      area: "Kajang",
      status: "saved",
      confirmedArea: "Kajang",
    }),
  );
  expect(
    screen.getByText(/Notification town confirmed: Kajang/),
  ).toBeInTheDocument();
  act(() =>
    publishWeatherSyncState({
      uid: "citizen",
      area: "Kajang",
      status: "disabled",
    }),
  );
  expect(
    screen.getByText(/Weather notifications are off for this browser/),
  ).toBeInTheDocument();
  rerender(<CitizenPushSettings uid="other" />);
  expect(
    screen.queryByText(/Notification town confirmed/),
  ).not.toBeInTheDocument();
});
it("keeps Settings disabled after turning off during a pending town save", async () => {
  let finish!: (value: boolean) => void;
  push.sync.mockImplementationOnce(
    () =>
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <>
      <WeatherPushPreferenceSync uid="citizen" area="Kajang" />
      <CitizenPushSettings uid="citizen" />
    </>,
  );
  await userEvent.click(
    await screen.findByRole("switch", {
      name: "SOS and weather notifications",
      checked: true,
    }),
  );
  expect(
    screen.getByText("Weather notifications are off for this browser."),
  ).toBeVisible();
  await act(async () => finish(true));
  expect(
    screen.getByText("Weather notifications are off for this browser."),
  ).toBeVisible();
  expect(
    screen.queryByText(/Notification town confirmed/),
  ).not.toBeInTheDocument();
});
it("retains the confirmed notification state after a failed save", async () => {
  push.disable.mockRejectedValueOnce(
    new Error("Could not save notification settings."),
  );
  render(<CitizenPushSettings uid="citizen" />);
  const toggle = await screen.findByRole("switch", { checked: true });
  await userEvent.click(toggle);
  expect(
    await screen.findByText("Could not save notification settings."),
  ).toBeVisible();
  expect(toggle).toHaveAttribute("aria-checked", "true");
  expect(toggle).toBeEnabled();
});
it("enrolls Volunteer notifications with its explicit role", async () => {
  push.enabled.mockResolvedValueOnce(false);
  render(<CitizenPushSettings uid="volunteer" role="volunteer" />);
  const toggle = await screen.findByRole("switch", { checked: false });
  await userEvent.click(toggle);
  expect(push.enable).toHaveBeenCalledWith("volunteer", "volunteer", undefined);
  expect(toggle).toHaveAttribute("aria-checked", "true");
});
it("requires an explicit Admin town and saves only that choice", async () => {
  push.enabled.mockResolvedValueOnce(false);
  render(<CitizenPushSettings uid="admin" role="admin" />);
  const select = screen.getByRole("combobox", { name: "Notification town" });
  const toggle = await screen.findByRole("switch", { checked: false });
  expect(toggle).toBeDisabled();
  expect(push.sync).not.toHaveBeenCalledWith("admin", expect.anything());
  await userEvent.selectOptions(select, "Klang");
  await userEvent.click(toggle);
  expect(push.enable).toHaveBeenCalledWith("admin", "admin", "Klang");
  expect(screen.getByText(/Notification town confirmed: Klang/)).toBeVisible();
});
