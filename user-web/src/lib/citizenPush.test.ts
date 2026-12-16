// Tests for citizen Push.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const identity = vi.hoisted(() => ({
  currentUser: { uid: "TEST-ONLY-user" } as { uid: string } | null,
}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock("./firebase", () => ({ auth: identity }));
vi.mock("./supabase", () => ({ supabase: { rpc } }));
const subscription = {
  endpoint: "https://fcm.googleapis.com/TEST-ONLY",
  toJSON: () => ({
    endpoint: "https://fcm.googleapis.com/TEST-ONLY",
    keys: { p256dh: "key", auth: "auth" },
  }),
  unsubscribe: vi.fn(async () => true),
};
const registration = {
  pushManager: {
    getSubscription: vi.fn(async () => subscription),
    subscribe: vi.fn(async () => subscription),
  },
};
const register = vi.fn(async () => registration);
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("VITE_CITIZEN_PUSH_VAPID_PUBLIC_KEY", "TEST-ONLY-key");
  identity.currentUser = { uid: "TEST-ONLY-user" };
  localStorage.clear();
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", {
    permission: "granted",
    requestPermission: async () => "granted",
  });
  vi.stubGlobal("navigator", {
    serviceWorker: {
      register,
      getRegistration: async () => registration,
      ready: Promise.resolve(registration),
    },
  });
  rpc.mockImplementation((_name: string, args: { p_enabled?: boolean }) => ({
    abortSignal: async () => ({ data: args.p_enabled ?? true, error: null }),
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
it("registers Volunteer with trusted role RPC and root worker scope", async () => {
  const push = await import("./citizenPush");
  await push.enableCitizenPush("TEST-ONLY-user", "volunteer");
  expect(rpc).toHaveBeenCalledWith(
    "set_app_push_device",
    expect.objectContaining({ p_role: "volunteer", p_enabled: true }),
  );
  expect(register).toHaveBeenCalledWith("/citizen-push-worker.js", {
    scope: "/",
  });
  expect(await push.citizenPushEnabled("TEST-ONLY-user", "volunteer")).toBe(
    true,
  );
  expect(await push.citizenPushEnabled("TEST-ONLY-user", "admin")).toBe(false);
});
it("does not silently choose Admin town and requires explicit selection", async () => {
  const push = await import("./citizenPush");
  await expect(
    push.enableCitizenPush("TEST-ONLY-user", "admin"),
  ).rejects.toThrow(/town/i);
  expect(rpc).not.toHaveBeenCalled();
  await push.enableCitizenPush("TEST-ONLY-user", "admin", "Klang");
  expect(rpc).toHaveBeenCalledWith(
    "set_citizen_weather_area",
    expect.objectContaining({ p_area: "Klang" }),
  );
});
it("falls back to legacy only for Citizen missing new migration", async () => {
  rpc.mockImplementationOnce(() => ({
    abortSignal: async () => ({ data: null, error: { code: "PGRST202" } }),
  }));
  const push = await import("./citizenPush");
  await push.enableCitizenPush("TEST-ONLY-user");
  expect(rpc).toHaveBeenCalledWith(
    "set_citizen_push_device",
    expect.objectContaining({ p_enabled: true }),
  );
});
it("keeps confirmed enabled state when disabling fails", async () => {
  const push = await import("./citizenPush");
  await push.enableCitizenPush("TEST-ONLY-user", "volunteer");
  rpc.mockImplementationOnce(() => ({
    abortSignal: async () => ({ data: null, error: { message: "offline" } }),
  }));
  await expect(
    push.disableCitizenPush("TEST-ONLY-user", "volunteer"),
  ).rejects.toThrow(/save notification/);
  expect(await push.citizenPushEnabled("TEST-ONLY-user", "volunteer")).toBe(
    true,
  );
  expect(subscription.unsubscribe).not.toHaveBeenCalled();
});
it("does not fall back on authorization failure or for missing Volunteer command", async () => {
  const push = await import("./citizenPush");
  rpc.mockImplementationOnce(() => ({
    abortSignal: async () => ({ data: null, error: { code: "42501" } }),
  }));
  await expect(push.enableCitizenPush("TEST-ONLY-user")).rejects.toThrow(
    /save notification/,
  );
  expect(rpc).not.toHaveBeenCalledWith(
    "set_citizen_push_device",
    expect.anything(),
  );
  rpc.mockClear();
  rpc.mockImplementationOnce(() => ({
    abortSignal: async () => ({ data: null, error: { code: "PGRST202" } }),
  }));
  await expect(
    push.enableCitizenPush("TEST-ONLY-user", "volunteer"),
  ).rejects.toThrow(/save notification/);
  expect(rpc).toHaveBeenCalledOnce();
});
it("sign-out removes the browser subscription even when device removal fails", async () => {
  const push = await import("./citizenPush");
  await push.enableCitizenPush("TEST-ONLY-user", "volunteer");
  rpc.mockImplementationOnce(() => ({
    abortSignal: async () => ({ data: null, error: { code: "42501" } }),
  }));
  await push.disableCitizenPush("TEST-ONLY-user");
  expect(subscription.unsubscribe).toHaveBeenCalledOnce();
  expect(await push.citizenPushEnabled("TEST-ONLY-user")).toBe(false);
});
