// Tests for resource Data.
import { afterEach, expect, it, vi } from "vitest";
import { resourceSource } from "./resourceData";

const reference = "00000000-0000-4000-8000-000000000024";
const assessment = "00000000-0000-4000-8000-000000000025";
const actor = vi.hoisted(() => ({
  currentUser: { uid: "TEST-volunteer", emailVerified: true } as {
    uid: string;
    emailVerified: boolean;
  } | null,
}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../lib/firebase", () => ({ auth: actor }));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc } }));
// Handles context for this feature.
const context = () => ({
  actorUid: "TEST-volunteer",
  signal: new AbortController().signal,
});
// Handles payload for this feature.
const payload = () => ({
  state: "succeeded",
  assessment_id: assessment,
  reviewed_at: "2026-11-23T16:01:00Z",
  generated_at: "2026-11-23T16:00:00Z",
  evidence_stale: false,
  resources: [
    {
      resource: "Mobility assistance",
      reason: "TEST ONLY: limited mobility reported.",
      evidence_ids: ["report:description"],
      excerpts: ["limited mobility"],
      confirmation_needed: true,
    },
  ],
  limitations: ["TEST ONLY: equipment availability has not been verified."],
});
// Handles respond for this feature.
function respond(data: unknown, error: unknown = null) {
  rpc.mockReturnValue({
    abortSignal: vi.fn().mockResolvedValue({ data, error }),
  });
}
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  actor.currentUser = { uid: "TEST-volunteer", emailVerified: true };
});

it("reads the reviewed assigned projection through the trusted RPC without private Admin fields", async () => {
  respond({
    ...payload(),
    assessment: { summary: "PRIVATE MUST NOT BE PROJECTED" },
    reviewer_uid: "PRIVATE",
  });
  const data = await resourceSource.load(reference, context());
  expect(rpc).toHaveBeenCalledWith("get_mission_ai_resources", {
    p_reference: reference,
  });
  expect(data.state).toBe("reviewed");
  if (data.state === "reviewed") {
    expect(data.assessmentId).toBe(assessment);
    expect(data.resources[0]).toEqual({
      resource: "Mobility assistance",
      reason: "TEST ONLY: limited mobility reported.",
      confirmationNeeded: true,
    });
    expect(data.generatedAt).toBe("2026-11-23T16:00:00Z");
  }
  expect(JSON.stringify(data)).not.toContain("PRIVATE");
  expect(JSON.stringify(data)).not.toContain("excerpts");
});

it("suppresses unreviewed responses and never supplies sample equipment", async () => {
  respond({
    state: "unavailable",
    assessment_id: null,
    resources: [],
    reviewed_at: null,
    generated_at: null,
    limitations: [],
    evidence_stale: false,
  });
  expect(await resourceSource.load(reference, context())).toEqual({
    state: "unavailable",
  });
  respond({ ...payload(), state: "unavailable" });
  await expect(resourceSource.load(reference, context())).rejects.toThrow();
});

it.each(["42501", "PGRST202"])(
  "fails honestly on denied access or unavailable migration (%s)",
  async (code) => {
    respond(payload(), { code });
    await expect(resourceSource.load(reference, context())).rejects.toThrow();
  },
);

it.each([
  "missing_review",
  "false_confirmation",
  "malformed_time",
  "future_review",
  "unknown_resource",
  "oversized",
  "negative_order",
  "bad_id",
])("rejects malformed reviewed guidance: %s", async (mutation) => {
  const data = payload();
  if (mutation === "missing_review") data.reviewed_at = "";
  if (mutation === "false_confirmation")
    data.resources[0].confirmation_needed = false;
  if (mutation === "malformed_time") data.generated_at = "yesterday";
  if (mutation === "future_review") data.reviewed_at = "2099-01-01T00:00:00Z";
  if (mutation === "unknown_resource")
    data.resources[0].resource = "Guaranteed safe route";
  if (mutation === "oversized")
    data.resources = Array.from({ length: 13 }, () => data.resources[0]);
  if (mutation === "negative_order") data.reviewed_at = "2026-11-23T15:00:00Z";
  if (mutation === "bad_id") data.assessment_id = "not-an-id";
  respond(data);
  await expect(resourceSource.load(reference, context())).rejects.toThrow();
});

it("keeps stale and empty reviewed responses explicit", async () => {
  respond({ ...payload(), evidence_stale: true });
  const stale = await resourceSource.load(reference, context());
  expect(stale.state === "reviewed" && stale.stale).toBe(true);
  respond({ ...payload(), resources: [] });
  const empty = await resourceSource.load(reference, context());
  expect(empty.state === "reviewed" && empty.resources).toEqual([]);
});

it("checks verified identity before and after reading and rejects invalid references", async () => {
  respond(payload());
  actor.currentUser = null;
  await expect(resourceSource.load(reference, context())).rejects.toThrow();
  expect(rpc).not.toHaveBeenCalled();
  actor.currentUser = { uid: "TEST-volunteer", emailVerified: false };
  await expect(resourceSource.load(reference, context())).rejects.toThrow();
  actor.currentUser.emailVerified = true;
  await expect(resourceSource.load("invalid", context())).rejects.toThrow();
  rpc.mockReturnValue({
    abortSignal: () => {
      actor.currentUser = { uid: "OTHER", emailVerified: true };
      return Promise.resolve({ data: payload(), error: null });
    },
  });
  await expect(resourceSource.load(reference, context())).rejects.toThrow();
});

it("bounds a hung transport and honours caller cancellation", async () => {
  vi.useFakeTimers();
  const result = { caught: false };
  rpc.mockReturnValue({ abortSignal: () => new Promise(() => {}) });
  const pending = resourceSource.load(reference, context()).catch(() => {
    result.caught = true;
  });
  await vi.advanceTimersByTimeAsync(12_001);
  expect(result.caught).toBe(true);
  await pending;
  const controller = new AbortController();
  controller.abort();
  await expect(
    resourceSource.load(reference, {
      actorUid: "TEST-volunteer",
      signal: controller.signal,
    }),
  ).rejects.toThrow();
});
