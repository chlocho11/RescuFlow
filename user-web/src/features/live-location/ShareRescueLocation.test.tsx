// Tests for Share Rescue Location.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import {
  ActiveRescueLocationNotice,
  RescueLocationSharingProvider,
  ShareRescueLocation,
} from "./ShareRescueLocation";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), position: vi.fn() }));
vi.mock("../../lib/firebase", () => ({
  auth: { currentUser: { uid: "test-owner" } },
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));

// Handles advance for this feature.

const advance = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
// Handles click for this feature.
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
// Handles mount for this feature.
const mount = () =>
  render(
    <ShareRescueLocation
      reference="test-case"
      participant="volunteer"
      uid="test-owner"
    />,
  );
// Handles visibility for this feature.
function visibility(value: "visible" | "hidden") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(value);
  act(() => document.dispatchEvent(new Event("visibilitychange")));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("navigator", {
    onLine: true,
    geolocation: { getCurrentPosition: mocks.position },
  });
  visibility("visible");
  mocks.rpc.mockReset().mockReturnValue({
    abortSignal: async () => ({ data: true, error: null }),
  });
  mocks.position.mockReset().mockImplementation((resolve) =>
    resolve({
      timestamp: Date.now(),
      coords: { latitude: 3.12, longitude: 101.55, accuracy: 18 },
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("asks for GPS only after consent, sends a moved fix, pauses in background and stops the session", async () => {
  mount();
  expect(mocks.position).not.toHaveBeenCalled();
  click("Share my location");
  await advance();
  expect(mocks.rpc).toHaveBeenCalledWith(
    "share_sos_live_location",
    expect.objectContaining({
      p_action: "start",
      p_participant: "volunteer",
      p_latitude: 3.12,
    }),
  );
  const session = mocks.rpc.mock.calls[0][1].p_session;
  mocks.position.mockImplementation((resolve) =>
    resolve({
      timestamp: Date.now(),
      coords: { latitude: 3.13, longitude: 101.56, accuracy: 16 },
    }),
  );
  await advance(10_000);
  expect(mocks.rpc).toHaveBeenLastCalledWith(
    "share_sos_live_location",
    expect.objectContaining({
      p_action: "update",
      p_session: session,
      p_latitude: 3.13,
    }),
  );
  visibility("hidden");
  await advance(35_000);
  expect(mocks.rpc).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("status")).toHaveTextContent("paused");
  visibility("visible");
  await advance();
  expect(mocks.rpc).toHaveBeenCalledTimes(3);
  click("Stop sharing");
  await advance();
  expect(mocks.rpc).toHaveBeenLastCalledWith(
    "share_sos_live_location",
    expect.objectContaining({
      p_action: "stop",
      p_session: session,
    }),
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    "Location sharing stopped",
  );
  await advance(25_000);
  expect(mocks.rpc).toHaveBeenCalledTimes(4);
});

it("handles denied permission without sending location data", async () => {
  mocks.position.mockImplementation((_resolve, reject) => reject({ code: 1 }));
  mount();
  click("Share my location");
  await advance();
  expect(screen.getByRole("status")).toHaveTextContent("permission is blocked");
  expect(
    screen.getByRole("button", { name: "Share my location" }),
  ).toBeEnabled();
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("cancels a pending device fix without restarting sharing or leaving the button disabled", async () => {
  mocks.position.mockImplementation(() => {});
  mount();
  click("Share my location");
  click("Stop sharing");
  await advance();
  mocks.position.mock.calls[0][0]({
    timestamp: Date.now(),
    coords: { latitude: 3.12, longitude: 101.55, accuracy: 15 },
  });
  await advance();
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(
    screen.getByRole("button", { name: "Share my location" }),
  ).toBeEnabled();
});

it("continues foreground sharing from a mission into chat and provides a global stop control", async () => {
  render(
    <MemoryRouter>
      <RescueLocationSharingProvider uid="test-owner">
        <ActiveRescueLocationNotice />
        <Routes>
          <Route
            index
            element={
              <>
                <ShareRescueLocation
                  reference="test-case"
                  participant="volunteer"
                  uid="test-owner"
                />
                <Link to="/chat">Open chat</Link>
              </>
            }
          />
          <Route path="/chat" element={<h1>Chat</h1>} />
        </Routes>
      </RescueLocationSharingProvider>
    </MemoryRouter>,
  );
  click("Share my location");
  await advance();
  fireEvent.click(screen.getByRole("link", { name: "Open chat" }));
  expect(screen.getByRole("heading", { name: "Chat" })).toBeVisible();
  await advance(10_000);
  expect(mocks.rpc.mock.calls.map(([, args]) => args.p_action)).toEqual([
    "start",
    "update",
  ]);
  click("Stop sharing GPS");
  await advance();
  expect(mocks.rpc.mock.calls.map(([, args]) => args.p_action)).toEqual([
    "start",
    "update",
    "stop",
  ]);
});
