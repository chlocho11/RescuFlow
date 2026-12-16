// Tests for identity Resume.
import { afterEach, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({
  user: null as null | { getIdToken: ReturnType<typeof vi.fn> },
  listener: vi.fn(),
  unsubscribe: vi.fn(),
}));
vi.mock("./firebase", () => ({
  auth: {
    authStateReady: async () => {},
    get currentUser() {
      return state.user;
    },
  },
}));
vi.mock("firebase/auth", async () => ({
  ...(await vi.importActual("firebase/auth")),
  onIdTokenChanged: state.listener,
}));
import { observeIdentity } from "./googleAuth";
afterEach(() => {
  vi.clearAllMocks();
  state.user = null;
});
it("refreshes the persisted identity on resume without clearing it on network failure", async () => {
  state.listener.mockReturnValue(state.unsubscribe);
  state.user = {
    getIdToken: vi
      .fn()
      .mockRejectedValueOnce(
        Object.assign(Error("offline"), {
          code: "auth/network-request-failed",
        }),
      )
      .mockResolvedValue("fresh"),
  };
  const next = vi.fn(),
    error = vi.fn();
  const stop = observeIdentity(next, error);
  window.dispatchEvent(new Event("pageshow"));
  await vi.waitFor(() => expect(error).toHaveBeenCalledOnce());
  expect(next).not.toHaveBeenCalled();
  window.dispatchEvent(new Event("online"));
  await vi.waitFor(() => expect(next).toHaveBeenCalledWith(state.user));
  stop();
  window.dispatchEvent(new Event("online"));
  expect(state.unsubscribe).toHaveBeenCalledOnce();
  expect(state.user.getIdToken).toHaveBeenCalledTimes(2);
});
it("does not restore an old identity if sign-out happens during a refresh", async () => {
  let complete!: (value: string) => void;
  state.user = {
    getIdToken: vi.fn(
      () =>
        new Promise<string>((resolve) => {
          complete = resolve;
        }),
    ),
  };
  state.listener.mockReturnValue(state.unsubscribe);
  const next = vi.fn();
  const stop = observeIdentity(next, vi.fn());
  window.dispatchEvent(new Event("pageshow"));
  await vi.waitFor(() => expect(complete).toBeTypeOf("function"));
  state.user = null;
  complete("token");
  await Promise.resolve();
  await Promise.resolve();
  expect(next).not.toHaveBeenCalled();
  stop();
});
