import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LiveSos } from "../../../admin-web/src/pages/LiveSos";
const fake = vi.hoisted(() => ({
  rows: [] as object[], locations: [] as object[], error: false, allowed: true,
  detailRead: undefined as Promise<{ data: object[]; error: null }> | undefined,
  request: vi.fn(), order: vi.fn(), remove: vi.fn(), channel: vi.fn(), map: vi.fn(() => null),
  broadcast: undefined as (() => void) | undefined, locationBroadcast: undefined as (() => void) | undefined,
}));
vi.mock("../lib/supabase", () => ({ supabase: { rpc: (name: string) => ({
  abortSignal: async () => ({ data: name === "admin_sos_live_locations" ? fake.locations : fake.allowed, error: null }),
}), from: fake.request, realtime: { setAuth: async () => {} }, channel: fake.channel, removeChannel: fake.remove } }));
vi.mock("../components/maps/GoogleBasemap", () => ({ GoogleBasemap: fake.map }));
const fixture = (status = "under_review") => ({ reference: "controlled", received_at: "2026-11-21T12:00:00Z", assigned_at: null, status, review_note: null, citizen_sos_photos: [], original: { emergency: "Controlled SOS", location: { address: "Test location" }, people: 1, extraHelp: [], waterLevel: "ankle" } });
const tick = async (ms = 0) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
function visibility(state: string) { Object.defineProperty(document, "visibilityState", { configurable: true, value: state }); document.dispatchEvent(new Event("visibilitychange")); }
beforeEach(() => {
  vi.useFakeTimers(); fake.rows = []; fake.locations = []; fake.error = false; fake.allowed = true; fake.detailRead = undefined;
  fake.request.mockClear(); fake.order.mockClear(); fake.remove.mockClear(); fake.channel.mockClear(); fake.map.mockClear(); visibility("visible");
  fake.channel.mockImplementation(() => ({
    on(_type: string, filter: { event: string }, callback: () => void) {
      if (filter.event === "locations-changed") fake.locationBroadcast = callback;
      else fake.broadcast = callback;
      return this;
    }, subscribe() { return this; },
  }));
  fake.request.mockImplementation(() => {
    let detail = false;
    return { select() { return this; }, not() { return this; }, in() { return this; }, eq() { detail = true; return this; }, order(column: string) { fake.order(column); return this; }, limit() { return this; }, async abortSignal() { return detail && fake.detailRead ? fake.detailRead : { data: fake.rows, error: fake.error ? {} : null }; } };
  });
});
afterEach(() => { vi.useRealTimers(); visibility("visible"); });

it("follows a fresh Volunteer fix, updates its position on broadcast and expires the pin", async () => {
  fake.rows = [{ ...fixture("en_route"), assigned_at: "2026-11-21T12:00:00Z" }];
  const fix = { reference: "controlled", participant: "volunteer", latitude: 3.12, longitude: 101.55, accuracy: 18 };
  fake.locations = [{ ...fix, observed_at: new Date().toISOString() }];
  render(<MemoryRouter initialEntries={["/operations/controlled"]}>
    <Routes><Route path="/operations/:id" element={<LiveSos mode="operations" />} /></Routes>
  </MemoryRouter>);
  await tick();
  expect(screen.getByText(/±18 m/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Follow Volunteer" }));
  expect(fake.map).toHaveBeenLastCalledWith(expect.objectContaining({ center: { lat: 3.12, lng: 101.55 } }), undefined);
  fake.locations = [{ ...fix, latitude: 3.13, observed_at: new Date().toISOString() }];
  fake.locationBroadcast?.();
  await tick(2_000);
  expect(fake.map).toHaveBeenLastCalledWith(expect.objectContaining({ center: { lat: 3.13, lng: 101.55 } }), undefined);
  await tick(33_000);
  expect(within(screen.getByRole("region", { name: "Live location status" })).getByText("Stale GPS")).toBeVisible();
  await tick(55_000);
  expect(screen.queryByRole("button", { name: "Stop following Volunteer" })).toBeNull();
  expect(fake.map).toHaveBeenLastCalledWith(expect.objectContaining({ items: [] }), undefined);
});
for (const mode of ["queue", "missions", "dashboard", "operations"] as const) {
  it(`${mode} updates incoming/status/removal and recovers failure, hidden/resume/online with cleanup`, async () => {
    const view = render(<MemoryRouter><LiveSos mode={mode} /></MemoryRouter>); await tick();
    fake.rows = [fixture(mode === "missions" ? "assigned" : "under_review")]; await tick(15_000);
    if (mode === "dashboard") expect(screen.getByText("Counts cover the latest 1 SOS requests.")).toBeVisible(); else expect(screen.getByText("Controlled SOS")).toBeVisible();
    fake.rows = [fixture("en_route")]; await act(async () => { fake.broadcast?.(); }); await tick(200);
    if (mode !== "dashboard") expect(screen.getByText("En route")).toBeVisible();
    else expect(within(screen.getByRole("link", { name: /Ongoing missions/ })).getByText("1")).toBeVisible();
    fake.error = true; await tick(15_000); expect(screen.getByRole("alert")).toHaveTextContent("Requests could not be loaded."); expect(screen.queryByText("Counts cover the latest 0 SOS requests.")).toBeNull();
    fake.error = false; fake.rows = []; await act(async () => { window.dispatchEvent(new Event("online")); }); await tick(); expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText(mode === "dashboard" ? "Counts cover the latest 0 SOS requests." : mode === "operations" ? "No active cases." : mode === "missions" ? "No missions in this view." : "No requests in this view.")).toBeVisible();
    await act(async () => { visibility("hidden"); }); const count = fake.request.mock.calls.length; await tick(45_000); expect(fake.request).toHaveBeenCalledTimes(count);
    await act(async () => { window.dispatchEvent(new Event("online")); }); await tick(); expect(fake.request).toHaveBeenCalledTimes(count);
    fake.rows = [fixture("completed")]; await act(async () => { visibility("visible"); }); await tick(); expect(fake.request).toHaveBeenCalledTimes(count + 1);
    if (mode === "dashboard") expect(within(screen.getByRole("link", { name: /Completed missions/ })).getByText("1")).toBeVisible();
    else expect(screen.getByText("Completed", { selector: "span" })).toBeVisible();
    view.unmount(); const finalCount = fake.request.mock.calls.length; await tick(30_000); window.dispatchEvent(new Event("online")); expect(fake.request).toHaveBeenCalledTimes(finalCount); expect(fake.remove).toHaveBeenCalledTimes(1);
  });
}
for (const mode of ["queue", "missions"] as const) it(`${mode} retains the selected filter during passive refresh`, async () => {
  render(<MemoryRouter><LiveSos mode={mode} /></MemoryRouter>); await tick(); const name = mode === "queue" ? "Pending" : "Completed";
  fireEvent.click(screen.getByRole("button", { name })); await tick(); await tick(15_000); expect(screen.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
});
for (const drawer of [false, true]) it(`retains review notes in ${drawer ? "drawer with one refresh owner" : "queue detail"}`, async () => {
  fake.rows = [fixture()]; render(<MemoryRouter initialEntries={["/case/controlled"]}><Routes><Route path="/case/:id" element={<LiveSos mode={drawer ? "operations" : "queue"} />} /></Routes></MemoryRouter>); await tick();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Keep draft" } }); const before = fake.request.mock.calls.length; await tick(15_000);
  expect(screen.getByRole("textbox")).toHaveValue("Keep draft"); expect(fake.channel).toHaveBeenCalledTimes(1); expect(fake.request.mock.calls.length - before).toBe(drawer ? 2 : 1);
});

it.each(["read failure", "reviewer denial"])("withdraws open drawer details on parent %s and recovers the draft", async failure => {
  fake.rows = [fixture()];
  render(<MemoryRouter initialEntries={["/case/controlled"]}><Routes><Route path="/case/:id" element={<LiveSos mode="operations" />} /></Routes></MemoryRouter>);
  await tick();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Preserve draft after recovery" } });
  if (failure === "read failure") fake.error = true; else fake.allowed = false;
  await tick(15_000);
  const drawer = within(screen.getByRole("complementary", { name: "Case details" }));
  expect(drawer.queryByRole("textbox")).toBeNull();
  expect(drawer.queryByRole("button", { name: "Approve request" })).toBeNull();
  expect(drawer.queryByText("Test location")).toBeNull();
  expect(drawer.getByRole("alert")).toHaveTextContent(failure === "read failure" ? "Requests could not be loaded." : "This account does not have SOS reviewer access.");
  fake.error = false; fake.allowed = true;
  act(() => window.dispatchEvent(new Event("online"))); await tick();
  expect(drawer.getByRole("textbox")).toHaveValue("Preserve draft after recovery");
  expect(drawer.getByRole("button", { name: "Approve request" })).toBeVisible();
  expect(drawer.queryByRole("alert")).toBeNull();
});

it("keeps recovered drawer actions hidden until its own deferred read is confirmed", async () => {
  fake.rows = [fixture()];
  render(<MemoryRouter initialEntries={["/case/controlled"]}><Routes><Route path="/case/:id" element={<LiveSos mode="operations" />} /></Routes></MemoryRouter>);
  await tick();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Retain this draft" } });
  fake.error = true; await tick(15_000);
  let confirm!: (value: { data: object[]; error: null }) => void;
  fake.detailRead = new Promise(resolve => { confirm = resolve; });
  fake.error = false;
  act(() => window.dispatchEvent(new Event("online"))); await tick();
  const drawer = within(screen.getByRole("complementary", { name: "Case details" }));
  expect(drawer.queryByRole("button", { name: "Approve request" })).toBeNull();
  expect(drawer.queryByText("Test location")).toBeNull();
  await act(async () => { confirm({ data: [fixture()], error: null }); });
  expect(drawer.getByRole("textbox")).toHaveValue("Retain this draft");
  expect(drawer.getByRole("button", { name: "Approve request" })).toBeVisible();
});


it("requests newest date order and reflects the worker's new assessment on the next queue refresh", async () => {
  const row = fixture();
  fake.rows = [{ ...row, priority_level: "unassessed" }];
  render(<MemoryRouter><LiveSos mode="queue" /></MemoryRouter>);
  await tick();
  expect(fake.order.mock.calls.map(([column]) => column)).toEqual(["received_at", "reference"]);
  expect(screen.getByText("Needs Admin review")).toBeVisible();
  fake.rows = [{ ...row, priority_level: "high" }];
  await tick(15_000);
  expect(screen.getByText("High")).toBeVisible();
  expect(screen.queryByText("Needs Admin review")).toBeNull();
});
