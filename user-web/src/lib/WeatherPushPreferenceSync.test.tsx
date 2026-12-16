// Tests for Weather Push Preference Sync.
import { act, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WeatherPushPreferenceSync } from "./WeatherPushPreferenceSync";
import {
  retryWeatherPreferenceSync,
  useWeatherSyncState,
} from "./weatherPreferenceSyncState";
const sync = vi.hoisted(() =>
  vi.fn<(uid: string, area: string) => Promise<boolean>>(),
);
vi.mock("./citizenPush", () => ({ syncCitizenWeatherArea: sync }));
// Handles flush for this feature.
async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}
beforeEach(() => {
  sync.mockReset().mockResolvedValue(true);
  vi.useFakeTimers();
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
// Handles observe for this feature.
function observe(uid = "citizen", area: "Klang" | "Kajang" = "Klang") {
  return renderHook(() => useWeatherSyncState(uid, area));
}
it("publishes pending then confirmed town only after successful persistence", async () => {
  let finish!: (value: boolean) => void;
  sync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { result } = observe();
  render(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  expect(result.current).toEqual({
    uid: "citizen",
    area: "Klang",
    status: "saving",
  });
  await act(async () => finish(true));
  expect(result.current).toEqual({
    uid: "citizen",
    area: "Klang",
    status: "saved",
    confirmedArea: "Klang",
  });
});
it("keeps last confirmed town while a new selection saves and ignores superseded completion", async () => {
  const { rerender } = render(
    <WeatherPushPreferenceSync uid="citizen" area="Klang" />,
  );
  await flush();
  let old!: (value: boolean) => void;
  sync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        old = resolve;
      }),
  );
  rerender(<WeatherPushPreferenceSync uid="citizen" area="Kajang" />);
  const { result } = observe("citizen", "Kajang");
  expect(result.current).toMatchObject({
    status: "saving",
    confirmedArea: "Klang",
  });
  rerender(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  await flush();
  await act(async () => old(true));
  expect(result.current).toBeUndefined();
  const latest = observe();
  expect(latest.result.current).toMatchObject({
    status: "saved",
    area: "Klang",
  });
});
it("shows failed persistence and supports explicit retry and minute recovery", async () => {
  sync
    .mockRejectedValueOnce(new Error("offline"))
    .mockRejectedValueOnce(new Error("offline"));
  const { result } = observe();
  render(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  await flush();
  expect(result.current?.status).toBe("failed");
  act(() => retryWeatherPreferenceSync());
  await flush();
  expect(result.current?.status).toBe("failed");
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  expect(result.current?.status).toBe("saved");
});
it("reports timeout and ignores late success before a new retry succeeds", async () => {
  let late!: (value: boolean) => void;
  sync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        late = resolve;
      }),
  );
  const { result } = observe();
  render(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  await act(async () => vi.advanceTimersByTimeAsync(10_000));
  expect(result.current?.status).toBe("failed");
  await act(async () => late(true));
  expect(result.current?.status).toBe("failed");
  act(() => window.dispatchEvent(new Event("online")));
  await flush();
  expect(result.current?.status).toBe("saved");
});
it("does not label an off or unsupported device as synced", async () => {
  sync.mockResolvedValue(false);
  const { result } = observe();
  render(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  await flush();
  expect(result.current).toEqual({
    uid: "citizen",
    area: "Klang",
    status: "disabled",
  });
});
it("makes offline failure visible, suppresses hidden retries, and recovers on online/resume", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const { result } = observe();
  render(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  await flush();
  expect(result.current?.status).toBe("failed");
  expect(sync).not.toHaveBeenCalled();
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  await act(async () => vi.advanceTimersByTimeAsync(60_000));
  expect(sync).not.toHaveBeenCalled();
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  act(() => window.dispatchEvent(new Event("online")));
  await flush();
  expect(sync).not.toHaveBeenCalled();
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await flush();
  expect(result.current?.status).toBe("saved");
});
it("hides another UID/town and clears signed-out state despite late responses", async () => {
  let late!: (value: boolean) => void;
  sync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        late = resolve;
      }),
  );
  const { rerender, unmount } = render(
    <WeatherPushPreferenceSync uid="citizen" area="Klang" />,
  );
  const stranger = observe("other");
  const otherTown = observe("citizen", "Kajang");
  expect(stranger.result.current).toBeUndefined();
  expect(otherTown.result.current).toBeUndefined();
  rerender(<WeatherPushPreferenceSync uid="other" area="Klang" />);
  await flush();
  expect(stranger.result.current?.status).toBe("saved");
  await act(async () => late(true));
  expect(stranger.result.current?.status).toBe("saved");
  rerender(<WeatherPushPreferenceSync area="Klang" />);
  expect(stranger.result.current).toBeUndefined();
  unmount();
});
it("invalidates a pending success when the device is disabled", async () => {
  let finish!: (value: boolean) => void;
  sync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { result } = observe();
  render(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  act(() =>
    window.dispatchEvent(
      new CustomEvent("rescuflow:push-disabled", {
        detail: { uid: "citizen" },
      }),
    ),
  );
  expect(result.current?.status).toBe("disabled");
  await act(async () => finish(true));
  expect(result.current?.status).toBe("disabled");
});
it("does not drop an explicit retry while the previous attempt is pending", async () => {
  let finish!: (value: boolean) => void;
  sync
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValue(false);
  const { result } = observe();
  render(<WeatherPushPreferenceSync uid="citizen" area="Klang" />);
  act(() => retryWeatherPreferenceSync());
  await flush();
  expect(result.current?.status).toBe("disabled");
  expect(sync).toHaveBeenCalledTimes(2);
  await act(async () => finish(true));
  expect(result.current?.status).toBe("disabled");
});
