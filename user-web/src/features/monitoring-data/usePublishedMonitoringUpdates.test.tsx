// Tests for use Published Monitoring Updates.
import { act, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { usePublishedMonitoringUpdates } from "./usePublishedMonitoringUpdates";
const mocks = vi.hoisted(() => ({ versions: vi.fn(), snapshot: vi.fn() }));
vi.mock("./publishedMonitoring", () => ({
  publishedMonitoringUpdatedEvent: "rescuflow:monitoring-updated",
  invalidatePublishedMonitoring: vi.fn(),
  readMonitoringVersions: mocks.versions,
  readPublishedMonitoring: mocks.snapshot,
}));
// Handles Probe for this feature.
function Probe() {
  usePublishedMonitoringUpdates();
  return null;
}
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
it("retries an advertised version after payload failure and announces only confirmed snapshots", async () => {
  vi.useFakeTimers();
  mocks.versions.mockResolvedValue([{ kind: "water", revision: 2 }]);
  mocks.snapshot
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValue({ kind: "water", revision: 2, payload: {} });
  const update = vi.fn();
  window.addEventListener("rescuflow:monitoring-updated", update);
  try {
    render(<Probe />);
    await act(async () => {});
    expect(mocks.snapshot).toHaveBeenCalledOnce();
    expect(update).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTimeAsync(30000));
    expect(mocks.snapshot).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledOnce();
    await act(async () => vi.advanceTimersByTimeAsync(30000));
    expect(mocks.snapshot).toHaveBeenCalledTimes(2);
  } finally {
    window.removeEventListener("rescuflow:monitoring-updated", update);
  }
});
