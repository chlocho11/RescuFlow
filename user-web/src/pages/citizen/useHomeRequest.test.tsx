// Tests for use Home Request.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useHomeRequest } from "./useHomeRequest";
import type {
  TrackingRecord,
  TrackingSnapshot,
  TrackingSource,
} from "./trackingData";

vi.mock("./trackingData", () => ({
  trackingSource: { load: vi.fn() },
  trackingUpdateIntervalMs: 5_000,
}));
// Handles record for this feature.
const record = (
  reference: string,
  status: TrackingRecord["status"],
  submittedAt = "2026-11-21T10:00:00Z",
): TrackingRecord => ({
  reference,
  status,
  submittedAt,
  title: "Private",
  area: "Private",
  original: {
    people: 1,
    emergency: "Private",
    waterLevel: "Private",
    extraHelp: [],
    description: "Private",
  },
  history: [],
});
// Handles ready for this feature.
const ready = (...records: TrackingRecord[]): TrackingSnapshot => ({
  status: "ready",
  records,
});
// Handles flush for this feature.
async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("selects newest active request ahead of newer terminal history and exposes summary only", async () => {
  const source = {
    load: vi.fn(async () =>
      ready(
        record("old", "Approved"),
        record("done", "Completed", "2026-11-22T10:00:00Z"),
        record("active", "Assigned", "2026-11-21T12:00:00Z"),
      ),
    ),
  };
  const { result } = renderHook(() => useHomeRequest("citizen", source));
  expect(result.current).toBeNull();
  await flush();
  expect(result.current).toEqual({
    status: "ready",
    id: "active",
    reference: "active",
    label: "Assigned",
    submittedAt: "2026-11-21T12:00:00Z",
  });
});
it("uses newest terminal fallback and distinguishes empty and unavailable", async () => {
  const source = {
    load: vi
      .fn()
      .mockResolvedValueOnce(
        ready(
          record("old", "Rejected"),
          record("new", "Completed", "2026-11-22T10:00:00Z"),
        ),
      )
      .mockResolvedValueOnce(ready())
      .mockRejectedValueOnce(new Error("offline")),
  };
  const { result } = renderHook(() => useHomeRequest("citizen", source));
  await flush();
  expect(result.current).toMatchObject({ reference: "new" });
  await act(async () => vi.advanceTimersByTimeAsync(5_000));
  expect(result.current).toEqual({ status: "empty" });
  await act(async () => vi.advanceTimersByTimeAsync(5_000));
  expect(result.current).toEqual({ status: "unavailable" });
});
it("polls confirmed progress without subscribing and hides stale status on read failure", async () => {
  const source = {
    load: vi
      .fn()
      .mockResolvedValueOnce(ready(record("one", "Approved")))
      .mockResolvedValueOnce(ready(record("one", "En route")))
      .mockResolvedValueOnce({ status: "unavailable", records: [] }),
    subscribe: vi.fn(),
  };
  const { result } = renderHook(() => useHomeRequest("citizen", source));
  await flush();
  await act(async () => vi.advanceTimersByTimeAsync(5_000));
  expect(result.current).toMatchObject({ label: "En route" });
  await act(async () => vi.advanceTimersByTimeAsync(5_000));
  expect(result.current).toEqual({ status: "unavailable" });
  expect(source.subscribe).not.toHaveBeenCalled();
});
it("stops hidden polling, refreshes immediately on resume and online, and cleans up", async () => {
  const source = { load: vi.fn<TrackingSource["load"]>(async () => ready()) };
  const { unmount } = renderHook(() => useHomeRequest("citizen", source));
  await flush();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => vi.advanceTimersByTimeAsync(20_000));
  expect(source.load).toHaveBeenCalledTimes(1);
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await flush();
  expect(source.load).toHaveBeenCalledTimes(2);
  act(() => window.dispatchEvent(new Event("online")));
  await flush();
  expect(source.load).toHaveBeenCalledTimes(3);
  unmount();
  await act(async () => vi.advanceTimersByTimeAsync(10_000));
  expect(source.load).toHaveBeenCalledTimes(3);
});
it("masks previous account immediately and ignores late responses after switching or signing out", async () => {
  let resolveOld!: (value: TrackingSnapshot) => void;
  const source: TrackingSource = {
    load: vi.fn<TrackingSource["load"]>(({ actorUid }) =>
      actorUid === "old"
        ? new Promise<TrackingSnapshot>((resolve) => {
            resolveOld = resolve;
          })
        : Promise.resolve(ready(record("new", "Assigned"))),
    ),
  };
  const { result, rerender } = renderHook(
    ({ uid }) => useHomeRequest(uid, source),
    { initialProps: { uid: "old" as string | undefined } },
  );
  rerender({ uid: "new" });
  expect(result.current).toBeNull();
  await flush();
  expect(result.current).toMatchObject({ reference: "new" });
  await act(async () => resolveOld(ready(record("private-old", "Approved"))));
  expect(result.current).toMatchObject({ reference: "new" });
  rerender({ uid: undefined });
  expect(result.current).toEqual({ status: "unavailable" });
});
it("does not overlap slow reads and aborts an unmounted request", async () => {
  const source: TrackingSource = {
    load: vi.fn<TrackingSource["load"]>(
      () => new Promise<TrackingSnapshot>(() => {}),
    ),
  };
  const { unmount } = renderHook(() => useHomeRequest("citizen", source));
  await act(async () => vi.advanceTimersByTimeAsync(9_000));
  act(() => window.dispatchEvent(new Event("online")));
  expect(source.load).toHaveBeenCalledTimes(1);
  const call = vi.mocked(source.load).mock.calls[0][0];
  unmount();
  expect(call.signal.aborted).toBe(true);
});
it("bounds a hung read, aborts it, and recovers on reconnect even if the old source ignores abort", async () => {
  let resolveOld!: (value: TrackingSnapshot) => void;
  const source = {
    load: vi
      .fn<TrackingSource["load"]>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveOld = resolve;
          }),
      )
      .mockResolvedValue(ready(record("recovered", "Approved"))),
  };
  const { result } = renderHook(() => useHomeRequest("citizen", source));
  await act(async () => vi.advanceTimersByTimeAsync(10_000));
  expect(result.current).toEqual({ status: "unavailable" });
  expect(source.load.mock.calls[0][0].signal.aborted).toBe(true);
  act(() => window.dispatchEvent(new Event("online")));
  await flush();
  expect(result.current).toMatchObject({ reference: "recovered" });
  await act(async () => resolveOld(ready(record("late", "Assigned"))));
  expect(result.current).toMatchObject({ reference: "recovered" });
});
