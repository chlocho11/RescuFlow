// Tests for Google Provider Recovery.
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { GoogleProvider } from "./GoogleProvider";
import { useSession } from "./context";
const callbacks = vi.hoisted(() => ({
  next: undefined as undefined | ((user: unknown) => void),
  error: undefined as undefined | ((error: Error) => void),
}));
vi.mock("../lib/googleAuth", () => ({
  observeIdentity: (
    next: typeof callbacks.next,
    error: typeof callbacks.error,
  ) => {
    callbacks.next = next;
    callbacks.error = error;
    return () => {};
  },
  firebaseSignOut: vi.fn(),
  googleSignIn: vi.fn(),
  refreshIdentity: vi.fn(),
}));
vi.mock("../lib/citizenPush", () => ({ disableCitizenPush: vi.fn() }));
// Handles State for this feature.
function State() {
  const value = useSession();
  return (
    <p>{value.authReady ? (value.session?.uid ?? "guest") : "restoring"}</p>
  );
}
it("retains an established session on a temporary error but clears confirmed sign-out", () => {
  render(
    <MemoryRouter>
      <GoogleProvider>
        <State />
      </GoogleProvider>
    </MemoryRouter>,
  );
  act(() => callbacks.next?.({ uid: "TEST-session", emailVerified: true }));
  expect(screen.getByText("TEST-session")).toBeInTheDocument();
  act(() =>
    callbacks.error?.(
      Object.assign(Error("offline"), { code: "auth/network-request-failed" }),
    ),
  );
  expect(screen.getByText("TEST-session")).toBeInTheDocument();
  act(() => callbacks.next?.(null));
  expect(screen.getByText("guest")).toBeInTheDocument();
});
it("does not redirect to guest before restoration and rejects invalid sessions", () => {
  render(
    <MemoryRouter>
      <GoogleProvider>
        <State />
      </GoogleProvider>
    </MemoryRouter>,
  );
  act(() => callbacks.error?.(Error("offline")));
  expect(screen.getByText("restoring")).toBeInTheDocument();
  act(() =>
    callbacks.error?.(
      Object.assign(Error("revoked"), { code: "auth/user-token-expired" }),
    ),
  );
  expect(screen.getByText("guest")).toBeInTheDocument();
});
