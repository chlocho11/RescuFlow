// Tests for Admin Queue Updates.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LiveSos } from "../../../admin-web/src/pages/LiveSos";
const fake = vi.hoisted(() => ({
  rows: [] as object[],
  locations: [] as object[],
  error: false,
  allowed: true,
  request: vi.fn(),
  order: vi.fn(),
  remove: vi.fn(),
  channel: vi.fn(),
  map: vi.fn(() => null),
  broadcast: undefined as (() => void) | undefined,
  locationBroadcast: undefined as (() => void) | undefined,
}));
vi.mock("../lib/supabase", () => ({
  supabase: {
    rpc: (name: string) => ({
      abortSignal: async () => ({
        data:
          name === "admin_sos_live_locations" ? fake.locations : fake.allowed,
        error: null,
      }),
    }),
    from: fake.request,
    realtime: { setAuth: async () => {} },
    channel: fake.channel,
    removeChannel: fake.remove,
  },
}));
vi.mock("../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: fake.map,
}));
// Handles fixture for this feature.
const fixture = (status = "under_review") => ({
  reference: "controlled",
  received_at: "2026-11-21T12:00:00Z",
  assigned_at: null,
  status,
  review_note: null,
  citizen_sos_photos: [],
  original: {
    emergency: "Controlled SOS",
    location: { address: "Test location" },
    people: 1,
    extraHelp: [],
    waterLevel: "ankle",
  },
});
// Handles tick for this feature.
const tick = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
// Handles visibility for this feature.
function visibility(state: string) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}
beforeEach(() => {
  vi.useFakeTimers();
  fake.rows = [];
  fake.locations = [];
  fake.error = false;
  fake.allowed = true;
  fake.request.mockClear();
  fake.order.mockClear();
  fake.remove.mockClear();
  fake.channel.mockClear();
  fake.map.mockClear();
  visibility("visible");
  fake.channel.mockImplementation(() => ({
    on(_type: string, filter: { event: string }, callback: () => void) {
      if (filter.event === "locations-changed")
        fake.locationBroadcast = callback;
      else fake.broadcast = callback;
      return this;
    },
    subscribe() {
      return this;
    },
  }));
  fake.request.mockImplementation(() => ({
    select() {
      return this;
    },
    in() {
      return this;
    },
    eq() {
      return this;
    },
    order(column: string) {
      fake.order(column);
      return this;
    },
    limit() {
      return this;
    },
    async abortSignal() {
      return { data: fake.rows, error: fake.error ? {} : null };
    },
  }));
});
afterEach(() => {
  vi.useRealTimers();
  visibility("visible");
});

it("shows confirmed SOS locations on the unselected operations map", async () => {
  const makeCase = (reference: string, point: { lat: number; lng: number }, confirmed: boolean) => ({
    ...fixture("approved"), reference,
    original: { ...fixture().original, location: { address: reference, confirmed, point } },
  });
  fake.rows = [makeCase("klang", { lat: 3.04, lng: 101.45 }, true), makeCase("subang", { lat: 3.07, lng: 101.59 }, true), makeCase("unconfirmed", { lat: 3.1, lng: 101.6 }, false)];
  render(<MemoryRouter><LiveSos mode="operations" /></MemoryRouter>);
  await tick();
  expect(fake.map).toHaveBeenLastCalledWith(expect.objectContaining({
    items: expect.arrayContaining([
      expect.objectContaining({ id: "klang", position: { lat: 3.04, lng: 101.45 }, kind: "case" }),
      expect.objectContaining({ id: "subang", position: { lat: 3.07, lng: 101.59 }, kind: "case" }),
    ]),
    fitItems: true,
  }), undefined);
  expect(fake.map).toHaveBeenLastCalledWith(expect.objectContaining({
    items: expect.not.arrayContaining([expect.objectContaining({ id: "unconfirmed" })]),
  }), undefined);
});

it("follows a fresh Volunteer fix, updates its position on broadcast and expires the pin", async () => {
  fake.rows = [{ ...fixture("en_route"), assigned_at: "2026-11-21T12:00:00Z" }];
  const fix = {
    reference: "controlled",
    participant: "volunteer",
    latitude: 3.12,
    longitude: 101.55,
    accuracy: 18,
  };
  fake.locations = [{ ...fix, observed_at: new Date().toISOString() }];
  render(
    <MemoryRouter initialEntries={["/operations/controlled"]}>
      <Routes>
        <Route path="/operations/:id" element={<LiveSos mode="operations" />} />
      </Routes>
    </MemoryRouter>,
  );
  await tick();
  expect(screen.getByText(/±18 m/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Follow Volunteer" }));
  expect(fake.map).toHaveBeenLastCalledWith(
    expect.objectContaining({ center: { lat: 3.12, lng: 101.55 } }),
    undefined,
  );
  fake.locations = [
    { ...fix, latitude: 3.13, observed_at: new Date().toISOString() },
  ];
  fake.locationBroadcast?.();
  await tick(2_000);
  expect(fake.map).toHaveBeenLastCalledWith(
    expect.objectContaining({ center: { lat: 3.13, lng: 101.55 } }),
    undefined,
  );
  await tick(33_000);
  expect(
    within(
      screen.getByRole("region", { name: "Live location status" }),
    ).getByText("Stale GPS"),
  ).toBeVisible();
  await tick(55_000);
  expect(
    screen.queryByRole("button", { name: "Stop following Volunteer" }),
  ).toBeNull();
  expect(fake.map).toHaveBeenLastCalledWith(
    expect.objectContaining({ items: [] }),
    undefined,
  );
});
for (const mode of ["queue", "missions", "dashboard", "operations"] as const) {
  it(`${mode} updates incoming/status/removal and recovers failure, hidden/resume/online with cleanup`, async () => {
    const view = render(
      <MemoryRouter>
        <LiveSos mode={mode} />
      </MemoryRouter>,
    );
    await tick();
    fake.rows = [
      fixture(
        mode === "missions"
          ? "assigned"
          : mode === "operations"
            ? "approved"
            : "under_review",
      ),
    ];
    await tick(15_000);
    if (mode === "dashboard")
      expect(
        screen.getByText("Showing the latest 1 SOS requests."),
      ).toBeVisible();
    else expect(screen.getByText("Controlled SOS")).toBeVisible();
    fake.rows = [fixture("en_route")];
    await act(async () => {
      fake.broadcast?.();
    });
    await tick(200);
    if (mode !== "dashboard")
      expect(screen.getByText("En route")).toBeVisible();
    else
      expect(
        within(
          screen.getByRole("link", { name: /Active missions/ }),
        ).getByText("1"),
      ).toBeVisible();
    fake.error = true;
    await tick(15_000);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Requests could not be loaded.",
    );
    expect(
      screen.queryByText("Showing the latest 0 SOS requests."),
    ).toBeNull();
    fake.error = false;
    fake.rows = [];
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    await tick();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByText(
        mode === "dashboard"
          ? "Showing the latest 0 SOS requests."
          : mode === "operations"
            ? "No approved rescues in progress."
            : mode === "missions"
              ? "No missions in this view."
              : "No requests in this view.",
      ),
    ).toBeVisible();
    await act(async () => {
      visibility("hidden");
    });
    const count = fake.request.mock.calls.length;
    await tick(45_000);
    expect(fake.request).toHaveBeenCalledTimes(count);
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    await tick();
    expect(fake.request).toHaveBeenCalledTimes(count);
    fake.rows = [fixture("completed")];
    await act(async () => {
      visibility("visible");
    });
    await tick();
    expect(fake.request).toHaveBeenCalledTimes(count + 1);
    if (mode === "dashboard")
      expect(
        within(
          screen.getByRole("link", { name: /Completed/ }),
        ).getByText("1"),
      ).toBeVisible();
    else if (mode === "operations")
      expect(
        screen.getByText("No approved rescues in progress."),
      ).toBeVisible();
    else
      expect(screen.getByText("Completed", { selector: "span" })).toBeVisible();
    view.unmount();
    const finalCount = fake.request.mock.calls.length;
    await tick(30_000);
    window.dispatchEvent(new Event("online"));
    expect(fake.request).toHaveBeenCalledTimes(finalCount);
    expect(fake.remove).toHaveBeenCalledTimes(1);
  });
}
for (const mode of ["queue", "missions"] as const)
  it(`${mode} retains the selected filter during passive refresh`, async () => {
    render(
      <MemoryRouter>
        <LiveSos mode={mode} />
      </MemoryRouter>,
    );
    await tick();
    const name = mode === "queue" ? "Pending" : "Completed";
    fireEvent.click(screen.getByRole("button", { name }));
    await tick();
    await tick(15_000);
    expect(screen.getByRole("button", { name })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
it("retains review notes in the SOS Approval Queue", async () => {
  fake.rows = [fixture()];
  render(
    <MemoryRouter initialEntries={["/sos/controlled"]}>
      <Routes>
        <Route path="/sos/:id" element={<LiveSos mode="queue" />} />
      </Routes>
    </MemoryRouter>,
  );
  await tick();
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Keep draft" },
  });
  await tick(15_000);
  expect(screen.getByRole("textbox")).toHaveValue("Keep draft");
  expect(screen.getByRole("button", { name: "Approve request" })).toBeVisible();
});

it.each(["read failure", "reviewer denial"])(
  "withdraws confirmed dispatch details on %s and recovers on reconnect",
  async (failure) => {
    fake.rows = [fixture("approved")];
    render(
      <MemoryRouter initialEntries={["/case/controlled"]}>
        <Routes>
          <Route path="/case/:id" element={<LiveSos mode="operations" />} />
        </Routes>
      </MemoryRouter>,
    );
    await tick();
    const details = within(
      screen.getByRole("complementary", { name: "Case details" }),
    );
    expect(details.getByText("Test location")).toBeVisible();
    if (failure === "read failure") fake.error = true;
    else fake.allowed = false;
    await tick(15_000);
    expect(details.queryByText("Test location")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent(
      failure === "read failure"
        ? "Requests could not be loaded."
        : "This account does not have SOS reviewer access.",
    );
    fake.error = false;
    fake.allowed = true;
    act(() => window.dispatchEvent(new Event("online")));
    await tick();
    expect(details.getByText("Test location")).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  },
);

it("shows a case only after approval and keeps the pre-assignment map to live GPS", async () => {
  const record = {
    ...fixture(),
    original: {
      ...fixture().original,
      location: {
        point: { lat: 3, lng: 101 },
        address: "Confirmed test pickup",
      },
    },
  };
  fake.rows = [record];
  fake.locations = [
    {
      reference: record.reference,
      participant: "citizen",
      latitude: 3.04,
      longitude: 101.02,
      accuracy: 12,
      observed_at: new Date().toISOString(),
    },
  ];
  render(
    <MemoryRouter initialEntries={["/case/controlled"]}>
      <Routes>
        <Route path="/case/:id" element={<LiveSos mode="operations" />} />
      </Routes>
    </MemoryRouter>,
  );
  await tick();
  expect(screen.queryByText("Confirmed test pickup")).toBeNull();
  expect(fake.map).toHaveBeenLastCalledWith(
    expect.objectContaining({ items: [] }),
    undefined,
  );
  fake.rows = [
    { ...record, status: "approved" },
    { ...fixture("en_route"), reference: "other-rescue" },
  ];
  const location = {
    latitude: 3.06,
    longitude: 101.05,
    accuracy: 14,
    observed_at: new Date().toISOString(),
  };
  fake.locations.push(
    { ...location, participant: "volunteer", reference: "other-rescue" },
    { ...location, participant: "citizen", reference: "other-rescue" },
  );
  fake.broadcast?.();
  fake.locationBroadcast?.();
  await tick(2_000);
  const details = within(
    screen.getByRole("complementary", { name: "Case details" }),
  );
  expect(details.getByText("Awaiting Volunteer")).toBeVisible();
  expect(details.getByText("Confirmed test pickup")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Approve request" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Reject" })).toBeNull();
  expect(fake.map).toHaveBeenLastCalledWith(
    expect.objectContaining({
      items: [
        expect.objectContaining({ id: "citizen:controlled" }),
        expect.objectContaining({ id: "volunteer:other-rescue" }),
      ],
    }),
    undefined,
  );
  fake.rows = [
    { ...record, status: "assigned" },
    { ...fixture("en_route"), reference: "other-rescue" },
  ];
  fake.locations.push({
    ...location,
    participant: "volunteer",
    reference: "controlled",
  });
  fake.broadcast?.();
  fake.locationBroadcast?.();
  await tick(2_000);
  expect(details.getByText("Assigned")).toBeVisible();
  expect(fake.map).toHaveBeenLastCalledWith(
    expect.objectContaining({
      items: [
        expect.objectContaining({ id: "citizen:controlled" }),
        expect.objectContaining({ id: "volunteer:controlled" }),
        expect.objectContaining({ id: "confirmed-pickup" }),
      ],
    }),
    undefined,
  );
});

it("requests newest date order and reflects the worker's new assessment on the next queue refresh", async () => {
  const row = fixture();
  fake.rows = [{ ...row, priority_level: "unassessed" }];
  render(
    <MemoryRouter>
      <LiveSos mode="queue" />
    </MemoryRouter>,
  );
  await tick();
  expect(fake.order.mock.calls.map(([column]) => column)).toEqual([
    "received_at",
    "sos_id",
  ]);
  expect(screen.getByText("Needs Admin review")).toBeVisible();
  fake.rows = [{ ...row, priority_level: "high" }];
  await tick(15_000);
  expect(screen.getByText("High")).toBeVisible();
  expect(screen.queryByText("Needs Admin review")).toBeNull();
});
