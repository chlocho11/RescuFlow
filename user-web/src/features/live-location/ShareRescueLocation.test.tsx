import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ShareRescueLocation } from "./ShareRescueLocation";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), position: vi.fn() }));
vi.mock("../../lib/firebase", () => ({ auth: { currentUser: { uid: "test-owner" } } }));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));

const advance = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const mount = () => render(<ShareRescueLocation reference="test-case" participant="volunteer" uid="test-owner" />);
function visibility(value: "visible" | "hidden") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(value);
  act(() => document.dispatchEvent(new Event("visibilitychange")));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("navigator", { onLine: true, geolocation: { getCurrentPosition: mocks.position } });
  visibility("visible");
  mocks.rpc.mockReset().mockReturnValue({ abortSignal: async () => ({ data: true, error: null }) });
  mocks.position.mockReset().mockImplementation(resolve => resolve({
    timestamp: Date.now(), coords: { latitude: 3.12, longitude: 101.55, accuracy: 18 },
  }));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it("asks for GPS only after consent, sends a moved fix, pauses in background and stops the session", async () => {
  mount();
  expect(mocks.position).not.toHaveBeenCalled();
  click("Share my location");
  await advance();
  expect(mocks.rpc).toHaveBeenCalledWith("share_sos_live_location", expect.objectContaining({
    p_action: "start", p_participant: "volunteer", p_latitude: 3.12,
  }));
  const session = mocks.rpc.mock.calls[0][1].p_session;
  mocks.position.mockImplementation(resolve => resolve({
    timestamp: Date.now(), coords: { latitude: 3.13, longitude: 101.56, accuracy: 16 },
  }));
  await advance(10_000);
  expect(mocks.rpc).toHaveBeenLastCalledWith("share_sos_live_location", expect.objectContaining({
    p_action: "update", p_session: session, p_latitude: 3.13,
  }));
  visibility("hidden");
  await advance(35_000);
  expect(mocks.rpc).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("status")).toHaveTextContent("paused");
  visibility("visible");
  await advance();
  expect(mocks.rpc).toHaveBeenCalledTimes(3);
  click("Stop sharing");
  await advance();
  expect(mocks.rpc).toHaveBeenLastCalledWith("share_sos_live_location", expect.objectContaining({
    p_action: "stop", p_session: session,
  }));
  expect(screen.getByRole("status")).toHaveTextContent("Location sharing stopped");
  await advance(25_000);
  expect(mocks.rpc).toHaveBeenCalledTimes(4);
});

it("handles denied permission without sending location data", async () => {
  mocks.position.mockImplementation((_resolve, reject) => reject({ code: 1 }));
  mount();
  click("Share my location");
  await advance();
  expect(screen.getByRole("status")).toHaveTextContent("permission is blocked");
  expect(screen.getByRole("button", { name: "Share my location" })).toBeEnabled();
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("cancels a pending device fix without restarting sharing or leaving the button disabled", async () => {
  mocks.position.mockImplementation(() => {});
  mount();
  click("Share my location");
  click("Stop sharing");
  await advance();
  mocks.position.mock.calls[0][0]({ timestamp: Date.now(), coords: { latitude: 3.12, longitude: 101.55, accuracy: 15 } });
  await advance();
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Share my location" })).toBeEnabled();
});
