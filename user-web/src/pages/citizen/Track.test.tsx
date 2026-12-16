// Tests for Track.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { Track } from "./Track";
import type { TrackingSnapshot, TrackingSource } from "./trackingData";
import { trackingUpdateIntervalMs } from "./trackingData";
afterEach(() => vi.useRealTimers());
const identity = vi.hoisted(() => ({ uid: "A" }));
const readRequests = vi.hoisted(() => vi.fn());
vi.mock("../../app/context", async (original) => ({
  ...(await original<typeof import("../../app/context")>()),
  useSession: () => ({ session: { uid: identity.uid } }),
}));
vi.mock("../../lib/firebase", () => ({ auth: { currentUser: identity } }));
vi.mock("../../lib/supabase", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({ order: () => ({ abortSignal: readRequests }) }),
      }),
    }),
  },
}));
it("clears the previous person's records as soon as the UID changes", async () => {
  const resolve = new Map<string, (value: TrackingSnapshot) => void>();
  const source: TrackingSource = {
    load: ({ actorUid }) => new Promise((next) => resolve.set(actorUid!, next)),
    cancel: vi.fn(),
  };
  const view = render(
    <MemoryRouter>
      <Track dataSource={source} />
    </MemoryRouter>,
  );
  await act(async () =>
    resolve.get("A")!({
      status: "ready",
      records: [
        {
          reference: "A-only",
          title: "First account request",
          area: "Example",
          submittedAt: "2026-10-25T00:00:00Z",
          status: "Under review",
          original: {
            people: 1,
            emergency: "Evacuation",
            waterLevel: "Not sure",
            extraHelp: [],
            description: "Simulated",
          },
          history: [],
        },
      ],
    }),
  );
  expect(screen.getByText("First account request")).toBeInTheDocument();
  identity.uid = "B";
  view.rerender(
    <MemoryRouter>
      <Track dataSource={source} />
    </MemoryRouter>,
  );
  expect(screen.queryByText("First account request")).not.toBeInTheDocument();
  await act(async () => resolve.get("B")!({ status: "ready", records: [] }));
  expect(screen.getByRole("group", { name: "Request filters" })).toBeVisible();
  expect(screen.queryByText("No active request")).toBeNull();
});

it("shows new requests and each stored mission stage automatically", async () => {
  identity.uid = "citizen";
  vi.useFakeTimers();
  const timestamp = "2026-11-10T04:00:00Z";
  const row = {
    reference: "test-mission",
    received_at: timestamp,
    status: "assigned",
    original: {
      emergency: "Medical help",
      people: 1,
      extraHelp: [],
      location: { address: "Test location" },
    },
    citizen_sos_photos: [],
    mission_progress: {} as Record<string, string>,
  };
  readRequests.mockResolvedValue({ data: [], error: null });
  const view = render(
    <MemoryRouter>
      <Track />
    </MemoryRouter>,
  );
  await act(async () => {});
  expect(screen.getByRole("group", { name: "Request filters" })).toBeVisible();
  expect(screen.queryByRole("link", { name: "Request rescue" })).toBeNull();
  expect(
    screen.queryByRole("button", { name: "Refresh requests" }),
  ).not.toBeInTheDocument();
  readRequests.mockImplementation(async () => ({ data: [row], error: null }));
  // Handles advance for this feature.
  const advance = () =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(trackingUpdateIntervalMs);
    });
  await advance();
  expect(screen.getByText("Assigned")).toBeInTheDocument();
  const stages = [
    ["en_route", "On the way"],
    ["assistance_in_progress", "Assistance in progress"],
    ["completed", "Completed"],
  ];
  for (const [status, label] of stages) {
    row.status = status;
    row.mission_progress[status] = timestamp;
    await advance();
    expect(
      screen.getByRole("button", {
        name: new RegExp(`Medical help.*${label}`),
      }),
    ).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole("button", { name: "Completed" }));
  fireEvent.click(
    screen.getByRole("button", { name: /Medical help.*Completed/ }),
  );
  const detail = within(screen.getByRole("dialog"));
  expect(detail.getByText("On the way")).toBeInTheDocument();
  expect(detail.getByText("Assistance in progress")).toBeInTheDocument();
  view.unmount();
  const reads = readRequests.mock.calls.length;
  await advance();
  expect(readRequests).toHaveBeenCalledTimes(reads);
});
