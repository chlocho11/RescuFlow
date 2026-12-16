// Tests for app Notification Data.
import { afterEach, expect, it, vi } from "vitest";
import {
  appNotificationSource,
  notificationDestination,
} from "./appNotificationData";
const mocks = vi.hoisted(() => ({
  user: { uid: "recipient", emailVerified: true },
  rpc: vi.fn(),
}));
vi.mock("../../lib/firebase", () => ({
  auth: {
    get currentUser() {
      return mocks.user;
    },
  },
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));
const id = "80000000-0000-4000-8000-000000000001";
const reference = "80000000-0000-4000-8000-000000000002";
// Handles row for this feature.
const row = () => ({
  id,
  kind: "chat",
  reference,
  area: null,
  severity: null,
  title: "New rescue message",
  body: "Open RescuFlow to read your message.",
  details: { messageId: id },
  at: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 60000).toISOString(),
  read: false,
});
afterEach(() => {
  mocks.user = { uid: "recipient", emailVerified: true };
  vi.clearAllMocks();
});

it("uses an authenticated owner read and validates the event contract", async () => {
  mocks.rpc.mockReturnValue({
    abortSignal: () => Promise.resolve({ data: [row()] }),
  });
  const result = await appNotificationSource.load(
    "recipient",
    new AbortController().signal,
  );
  expect(mocks.rpc).toHaveBeenCalledWith("list_app_notifications", {
    p_uid: "recipient",
    p_limit: 100,
  });
  expect(result.status).toBe("ready");
  expect(result.records[0].reference).toBe(reference);
});
it("withdraws a response if the signed-in account changes during the read", async () => {
  mocks.rpc.mockReturnValue({
    abortSignal: async () => {
      mocks.user = { uid: "other", emailVerified: true };
      return { data: [row()] };
    },
  });
  const result = await appNotificationSource.load(
    "recipient",
    new AbortController().signal,
  );
  expect(result).toEqual({ status: "unavailable", records: [] });
});
it("rejects unknown kinds and invalid references instead of creating a notification", async () => {
  mocks.rpc.mockReturnValue({
    abortSignal: () =>
      Promise.resolve({
        data: [{ ...row(), reference: "https://evil.example" }],
      }),
  });
  expect(
    (
      await appNotificationSource.load(
        "recipient",
        new AbortController().signal,
      )
    ).status,
  ).toBe("unavailable");
});
it("constructs role-safe destinations rather than using a server-supplied external path", () => {
  const event = { ...row(), kind: "chat" as const, reference, read: false };
  expect(notificationDestination(event, "citizen")).toBe("/chat/" + reference);
  expect(notificationDestination(event, "volunteer")).toBe(
    "/volunteer/chat/" + reference,
  );
  expect(
    notificationDestination({ ...event, kind: "admin_review" }, "admin"),
  ).toBe("/admin/sos/" + reference);
});
it("rejects reads and acknowledgements for another identity", async () => {
  expect(
    (
      await appNotificationSource.load(
        "someone-else",
        new AbortController().signal,
      )
    ).status,
  ).toBe("unavailable");
  await expect(
    appNotificationSource.markRead(
      "someone-else",
      [id],
      new AbortController().signal,
    ),
  ).rejects.toThrow();
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("accepts public PPS updates and routes each role to Alerts", async () => {
  mocks.rpc.mockReturnValue({
    abortSignal: () =>
      Promise.resolve({
        data: [
          {
            ...row(),
            kind: "pps",
            reference: null,
            area: "Klang",
            details: {
              stationName: "Dewan Test",
              distanceKm: 2,
              change: "opened",
            },
          },
        ],
      }),
  });
  const result = await appNotificationSource.load(
    "recipient",
    new AbortController().signal,
  );
  expect(result.status).toBe("ready");
  expect(notificationDestination(result.records[0], "citizen")).toBe("/alerts");
  expect(notificationDestination(result.records[0], "volunteer")).toBe(
    "/volunteer/alerts",
  );
  expect(notificationDestination(result.records[0], "admin")).toBe(
    "/admin/alerts",
  );
});

it.each(['flood_risk','rain_forecast'] as const)('accepts public %s events without a private rescue reference',async kind=>{
 mocks.rpc.mockReturnValue({abortSignal:()=>Promise.resolve({data:[{...row(),kind,reference:null,area:'Subang Jaya',details:{pushEligible:true}}]})});
 const result=await appNotificationSource.load('recipient',new AbortController().signal);
 expect(result.status).toBe('ready');expect(notificationDestination(result.records[0],'volunteer')).toBe('/volunteer/alerts');
});
