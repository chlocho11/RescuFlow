// Tests for weather Push.
import { act, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WeatherPushPreferenceSync } from "./WeatherPushPreferenceSync";

const sync = vi.hoisted(() => vi.fn(async () => true));
vi.mock("./citizenPush", () => ({ syncCitizenWeatherArea: sync }));
afterEach(() => {
  sync.mockClear();
  vi.useRealTimers();
});
it("syncs the selected town for the signed-in Citizen and resyncs town changes", async () => {
  const { rerender } = render(
    <WeatherPushPreferenceSync uid="test-citizen" area="Klang" />,
  );
  await waitFor(() =>
    expect(sync).toHaveBeenCalledWith("test-citizen", "Klang"),
  );
  rerender(<WeatherPushPreferenceSync uid="test-citizen" area="Subang Jaya" />);
  await waitFor(() =>
    expect(sync).toHaveBeenCalledWith("test-citizen", "Subang Jaya"),
  );
});
it("does not sync a signed-out account", () => {
  render(<WeatherPushPreferenceSync area="Klang" />);
  expect(sync).not.toHaveBeenCalled();
});
it("retries a failed sync on returning to the app", async () => {
  sync.mockRejectedValueOnce(new Error("offline"));
  render(<WeatherPushPreferenceSync uid="test-citizen" area="Klang" />);
  await waitFor(() => expect(sync).toHaveBeenCalledOnce());
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  await waitFor(() => expect(sync).toHaveBeenCalledTimes(2));
});
