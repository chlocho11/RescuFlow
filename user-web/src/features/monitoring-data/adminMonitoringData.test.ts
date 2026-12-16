// Tests for admin Monitoring Data.
import { afterEach, expect, it, vi } from "vitest";
import { adminMonitoringSource } from "../../../../admin-web/src/features/monitoring/monitoringAdminData";
const mocks = vi.hoisted(() => ({ uid: "admin", rpc: vi.fn() }));
vi.mock("../../lib/firebase", () => ({
  auth: {
    get currentUser() {
      return { uid: mocks.uid, emailVerified: true };
    },
  },
}));
vi.mock("../../lib/firebaseAccess", () => ({
  firebaseAccessToken: async () => "signed-test-token",
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));
const id = "80000000-0000-4000-8000-000000000001";
const draft = {
  id,
  kind: "water",
  payload: { schemaVersion: 1, stations: [] },
  report: { available: 0 },
  preparedAt: "2026-12-07T00:00:00Z",
  baseRevision: 0,
};
afterEach(() => {
  mocks.uid = "admin";
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
// Handles config for this feature.
function config() {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-test");
}
it("captures only after authentication and returns the validated staged draft", async () => {
  config();
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify({ draft })),
  );
  vi.stubGlobal("fetch", fetcher);
  expect(
    await adminMonitoringSource.prepare(
      "admin",
      "water",
      "collect",
      undefined,
      new AbortController().signal,
    ),
  ).toEqual(draft);
  expect(fetcher.mock.calls[0][1]).toEqual(
    expect.objectContaining({
      body: JSON.stringify({ action: "collect", kind: "water" }),
    }),
  );
});
it("publishes through the live-checked Edge boundary with the same supplied idempotency key", async () => {
  config();
  const publication = {
    kind: "water",
    revision: 1,
    publishedAt: "2026-12-07T00:00:00Z",
    report: { eventsCreated: 1 },
    alreadyPublished: false,
  };
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify({ publication })),
  );
  vi.stubGlobal("fetch", fetcher);
  expect(
    (
      await adminMonitoringSource.publish(
        "admin",
        id,
        id,
        new AbortController().signal,
      )
    ).revision,
  ).toBe(1);
  expect(fetcher.mock.calls[0][1]).toEqual(
    expect.objectContaining({
      body: JSON.stringify({ action: "publish", draftId: id, commandId: id }),
    }),
  );
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("withdraws a private response after the account changes", async () => {
  config();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      mocks.uid = "other";
      return new Response(JSON.stringify({ draft }));
    }),
  );
  await expect(
    adminMonitoringSource.prepare(
      "admin",
      "water",
      "collect",
      undefined,
      new AbortController().signal,
    ),
  ).rejects.toThrow(/account|sign in/i);
});

it("preserves a bounded server cooldown without confusing it with connection failure", async () => {
  config();
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify({ error: "Wait", retryAfterSeconds: 12 }), {
          status: 429,
          headers: { "Retry-After": "12" },
        }),
    ),
  );
  await expect(
    adminMonitoringSource.prepare(
      "admin",
      "water",
      "collect",
      undefined,
      new AbortController().signal,
    ),
  ).rejects.toMatchObject({ status: 429, retryAfterSeconds: 12 });
});
