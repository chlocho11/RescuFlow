// Tests for Citizen Rescue Events Provider.
import { rescueEventsFromTracking } from "./notificationData";
import { useNotifications } from "./useNotifications";
import { useHomeRequest } from "./useHomeRequest";
import { trackingSource } from "./trackingData";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import {
  CitizenRescueEventsProvider,
  useCitizenRescueEvents,
} from "./CitizenRescueEventsProvider";
import type {
  TrackingRecord,
  TrackingSnapshot,
  TrackingSource,
} from "./trackingData";
vi.mock("../../lib/firebase", () => ({
  auth: { currentUser: { uid: "citizen" } },
}));
vi.mock("./trackingData", () => ({
  trackingSource: { load: vi.fn() },
  trackingUpdateIntervalMs: 5_000,
}));
// Handles record for this feature.
const record = (labels: string[]): TrackingRecord => ({
  reference: "SOS-test",
  status: "Approved",
  submittedAt: "2026-11-22T00:00:00Z",
  title: "Private report",
  area: "Private address",
  original: {
    people: 1,
    emergency: "Private",
    waterLevel: "Private",
    extraHelp: [],
    description: "Private",
  },
  history: labels.map((label, i) => ({ label, at: `2026-11-22T00:0${i}:00Z` })),
});
// Handles ready for this feature.
const ready = (labels: string[]): TrackingSnapshot => ({
  status: "ready",
  records: [record(labels)],
});
// Handles mount for this feature.
function mount(source: TrackingSource, uid = "citizen") {
  return renderHook(() => useCitizenRescueEvents(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <CitizenRescueEventsProvider uid={uid} source={source}>
        {children}
      </CitizenRescueEventsProvider>
    ),
  });
}
// Handles flush for this feature.
async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}
beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it("populates unread history without a notice then announces later generic events while Track is absent", async () => {
  const source = {
    load: vi
      .fn()
      .mockResolvedValueOnce(ready(["Approved"]))
      .mockResolvedValue(ready(["Approved", "Assigned"])),
  };
  const { result } = mount(source);
  await flush();
  expect(result.current?.notificationsSnapshot?.records).toHaveLength(1);
  expect(result.current?.notice).toBeUndefined();
  await act(async () => vi.advanceTimersByTimeAsync(5_000));
  expect(result.current?.notice).toMatchObject({
    title: "A Volunteer accepted your SOS.",
    detail: "Rescue status update",
    reference: "SOS-test",
  });
  expect(
    result.current?.notificationsSnapshot?.records.filter((item) => !item.read),
  ).toHaveLength(2);
  act(() => result.current?.dismissNotice());
  expect(result.current?.notice).toBeUndefined();
  await act(async () => result.current?.markRequestRead("SOS-test"));
  expect(
    result.current?.notificationsSnapshot?.records.every((item) => item.read),
  ).toBe(true);
});
it("projects rejection, persists receipts and synchronises storage changes", async () => {
  const { result, unmount } = mount({ load: async () => ready(["Rejected"]) });
  await flush();
  const id = result.current!.notificationsSnapshot!.records[0].id;
  await act(async () => result.current?.markRead(id));
  expect(
    localStorage.getItem(`rescuflow:rescue-alert-read:citizen:${id}`),
  ).toBe("1");
  localStorage.removeItem(`rescuflow:rescue-alert-read:citizen:${id}`);
  act(() =>
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: `rescuflow:rescue-alert-read:citizen:${id}`,
      }),
    ),
  );
  expect(result.current?.notificationsSnapshot?.records[0].read).toBe(false);
  unmount();
});
it("bounds hung reads, prevents overlap and recovers without a late overwrite", async () => {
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
      .mockResolvedValue(ready(["Approved"])),
  };
  const { result } = mount(source);
  await act(async () => vi.advanceTimersByTimeAsync(9_000));
  act(() => window.dispatchEvent(new Event("online")));
  expect(source.load).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTimeAsync(1_000));
  expect(result.current?.error).toBe(true);
  expect(source.load.mock.calls[0][0].signal.aborted).toBe(true);
  act(() => window.dispatchEvent(new Event("online")));
  await flush();
  expect(result.current?.trackingSnapshot?.status).toBe("ready");
  await act(async () => resolveOld(ready(["Rejected"])));
  expect(result.current?.notificationsSnapshot?.records[0].title).toBe(
    "Your SOS was approved.",
  );
});
it("pauses hidden reads and clears data immediately on UID change", async () => {
  const source = { load: vi.fn(async () => ready(["Approved"])) };
  let uid = "citizen";
  const { result, rerender } = renderHook(() => useCitizenRescueEvents(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <CitizenRescueEventsProvider uid={uid} source={source}>
        {children}
      </CitizenRescueEventsProvider>
    ),
  });
  await flush();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => vi.advanceTimersByTimeAsync(20_000));
  expect(source.load).toHaveBeenCalledTimes(1);
  uid = "other";
  rerender();
  expect(result.current?.trackingSnapshot).toBeUndefined();
});

it("hides confirmed records on a failed refresh and restores them on reconnect", async () => {
  const source = {
    load: vi
      .fn()
      .mockResolvedValueOnce(ready(["Approved"]))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(ready(["Approved", "Assigned"])),
  };
  const { result } = mount(source);
  await flush();
  await act(async () => vi.advanceTimersByTimeAsync(5_000));
  expect(result.current?.trackingSnapshot).toEqual({
    status: "unavailable",
    records: [],
  });
  act(() => window.dispatchEvent(new Event("online")));
  await flush();
  expect(result.current?.notificationsSnapshot?.records).toHaveLength(2);
  expect(result.current?.notice?.title).toBe("A Volunteer accepted your SOS.");
});
it("reports receipt failures without clearing unread events", async () => {
  const { result } = mount({ load: async () => ready(["Approved"]) });
  await flush();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Storage disabled");
  });
  await expect(
    result.current?.markRead(
      result.current.notificationsSnapshot!.records[0].id,
    ),
  ).rejects.toThrow("Storage disabled");
  expect(result.current?.notificationsSnapshot?.records[0].read).toBe(false);
});

it("shares one owned query with Home and Alerts default hooks", async () => {
  const source = { load: vi.fn(async () => ready(["Approved"])) };
  const { result } = renderHook(
    () => ({
      events: useCitizenRescueEvents(),
      notifications: useNotifications(undefined, "citizen"),
      home: useHomeRequest("citizen"),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <CitizenRescueEventsProvider uid="citizen" source={source}>
          {children}
        </CitizenRescueEventsProvider>
      ),
    },
  );
  await flush();
  expect(result.current.home).toMatchObject({ reference: "SOS-test" });
  expect(result.current.notifications.snapshot).toBe(
    result.current.events?.notificationsSnapshot,
  );
  expect(source.load).toHaveBeenCalledTimes(1);
  expect(trackingSource.load).not.toHaveBeenCalled();
});

it("projects only timed rescue transitions with one reference and no private facts", () => {
  const events = rescueEventsFromTracking(
    ready([
      "Received",
      "Approved",
      "Assigned",
      "En route",
      "Assistance in progress",
      "Completed",
      "Rejected",
    ]),
  );
  expect(events.records).toHaveLength(6);
  expect(new Set(events.records.map((item) => item.reference))).toEqual(
    new Set(["SOS-test"]),
  );
  expect(new Set(events.records.map((item) => item.id)).size).toBe(6);
  expect(JSON.stringify(events)).not.toContain("Private");
});
