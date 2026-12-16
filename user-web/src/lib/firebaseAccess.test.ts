// Tests for firebase Access.
import { beforeEach, expect, it, vi } from "vitest";
const fixture = vi.hoisted(() => ({
  auth: {
    authStateReady: vi.fn(async () => {}),
    currentUser: null as null | {
      uid: string;
      emailVerified: boolean;
      getIdTokenResult: ReturnType<typeof vi.fn>;
    },
  },
}));
vi.mock("./firebase", () => ({ auth: fixture.auth }));
import { firebaseAccessToken } from "./firebaseAccess";
beforeEach(() => {
  vi.unstubAllGlobals();
  vi.stubEnv("VITE_SUPABASE_URL", "https://fixture.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "fixture-public-key");
  fixture.auth.currentUser = {
    uid: "fixture",
    emailVerified: true,
    getIdTokenResult: vi.fn(async () => ({
      token: "existing-token",
      claims: { role: "authenticated" },
    })),
  };
});
it("returns the Firebase token without another login or provisioning call when ready", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  expect(await firebaseAccessToken()).toBe("existing-token");
  expect(fetcher).not.toHaveBeenCalled();
});
it("provisions only a missing claim and refreshes the same Firebase identity", async () => {
  fixture.auth
    .currentUser!.getIdTokenResult.mockResolvedValueOnce({
      token: "initial-token",
      claims: {},
    })
    .mockResolvedValueOnce({
      token: "new-token",
      claims: { role: "authenticated" },
    });
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response('{"connected":true}', { status: 200 }),
  );
  vi.stubGlobal("fetch", fetcher);
  expect(await firebaseAccessToken()).toBe("new-token");
  expect(fetcher.mock.calls[0][1]).toMatchObject({
    body: "{}",
    headers: { Authorization: "Bearer initial-token" },
  });
  expect(fixture.auth.currentUser!.getIdTokenResult).toHaveBeenLastCalledWith(
    true,
  );
});
it("never uses a provisioning response after the browser account changes", async () => {
  fixture.auth.currentUser!.getIdTokenResult.mockResolvedValue({
    token: "initial-token",
    claims: {},
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      fixture.auth.currentUser = null;
      return new Response('{"connected":true}', { status: 200 });
    }),
  );
  await expect(firebaseAccessToken()).rejects.toThrow("account changed");
});
it("signed-out access has no token and unverified accounts cannot bootstrap", async () => {
  fixture.auth.currentUser!.emailVerified = false;
  await expect(firebaseAccessToken()).rejects.toThrow("Verify your email");
  fixture.auth.currentUser = null;
  expect(await firebaseAccessToken()).toBeNull();
});
