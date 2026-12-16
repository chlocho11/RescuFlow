// Tests for conversation Data.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { conversationSource, phoneHref } from "./conversationData";
const rpc = vi.hoisted(() => vi.fn());
const identity = vi.hoisted(() => ({
  currentUser: { uid: "TEST-citizen", emailVerified: true } as {
    uid: string;
    emailVerified: boolean;
  } | null,
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc } }));
vi.mock("../../lib/firebase", () => ({ auth: identity }));
const reference = "00000000-0000-4000-8000-000000000001";
const message = {
  id: "00000000-0000-4000-8000-000000000002",
  senderRole: "citizen",
  text: "TEST ONLY message",
  at: "2026-11-22T00:00:00Z",
};
// Handles dto for this feature.
const dto = () => ({
  reference,
  status: "assigned",
  actorRole: "citizen",
  canSend: true,
  partner: { name: "TEST partner", phone: "+60 12-345 6789" },
  messages: [message],
  hasOlder: false,
});
// Handles context for this feature.
const context = () => ({
  actorUid: "TEST-citizen",
  signal: new AbortController().signal,
});
beforeEach(() => {
  rpc.mockReset();
  identity.currentUser = { uid: "TEST-citizen", emailVerified: true };
});
// Handles respond for this feature.
function respond(data: unknown, error: unknown = null) {
  rpc.mockReturnValue({ abortSignal: vi.fn(async () => ({ data, error })) });
}
it("loads only a validated private conversation through the trusted RPC", async () => {
  respond({ ...dto(), ic: "discard-me" });
  const value = await conversationSource.load(reference, context());
  expect(rpc).toHaveBeenCalledWith("sos_conversation", {
    p_reference: reference,
  });
  expect(value.partner.name).toBe("TEST partner");
  expect(value).not.toHaveProperty("ic");
});
it("rejects wrong references, oversized or malformed messages and inconsistent completed permissions", async () => {
  for (const value of [
    { ...dto(), reference: "other" },
    { ...dto(), messages: [{ ...message, text: "x".repeat(2001) }] },
    { ...dto(), status: "completed" },
    { ...dto(), messages: [{ ...message, at: "yesterday" }] },
  ]) {
    respond(value);
    await expect(
      conversationSource.load(reference, context()),
    ).rejects.toThrow();
  }
});
it("requires the verified same Firebase owner before and after the command", async () => {
  respond(dto());
  identity.currentUser!.emailVerified = false;
  await expect(conversationSource.load(reference, context())).rejects.toThrow();
  expect(rpc).not.toHaveBeenCalled();
  identity.currentUser!.emailVerified = true;
  rpc.mockReturnValue({
    abortSignal: async () => {
      identity.currentUser = { uid: "other", emailVerified: true };
      return { data: dto(), error: null };
    },
  });
  await expect(conversationSource.load(reference, context())).rejects.toThrow();
});
it("passes the unchanged idempotency key and validates send acknowledgement", async () => {
  respond(message);
  const clientId = "00000000-0000-4000-8000-000000000003";
  expect(
    await conversationSource.send(
      reference,
      clientId,
      " TEST ONLY message ",
      context(),
    ),
  ).toEqual(message);
  expect(rpc).toHaveBeenCalledWith("send_sos_message", {
    p_reference: reference,
    p_client_id: clientId,
    p_text: "TEST ONLY message",
  });
  respond({ ...message, text: "different" });
  await expect(
    conversationSource.send(
      reference,
      clientId,
      "TEST ONLY message",
      context(),
    ),
  ).rejects.toThrow();
});
it("provides only a safe telephone handoff, never URL/control-code input", () => {
  expect(phoneHref("+60 12-345 6789")).toBe("tel:+60123456789");
  for (const bad of [
    "javascript:alert(1)",
    "123;phone-context=evil",
    "*123#",
    "123\n456",
    null,
  ])
    expect(phoneHref(bad)).toBeNull();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it("bounds a hung transport and cancels on caller abort", async () => {
  vi.useFakeTimers();
  rpc.mockReturnValue({ abortSignal: () => new Promise(() => {}) });
  const request = conversationSource.load(reference, context());
  const assertion = expect(request).rejects.toThrow();
  await vi.advanceTimersByTimeAsync(10000);
  await assertion;
  const controller = new AbortController();
  const cancelled = conversationSource.load(reference, {
    actorUid: "TEST-citizen",
    signal: controller.signal,
  });
  const cancelledAssertion = expect(cancelled).rejects.toThrow();
  controller.abort();
  await cancelledAssertion;
});
