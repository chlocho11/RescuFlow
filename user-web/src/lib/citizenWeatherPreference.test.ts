// Tests for citizen Weather Preference.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { syncCitizenWeatherArea } from "./citizenPush";

const identity = vi.hoisted(() => ({
  currentUser: { uid: "TEST-ONLY-citizen" } as { uid: string } | null,
}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock("./firebase", () => ({ auth: identity }));
vi.mock("./supabase", () => ({ supabase: { rpc } }));
beforeEach(() => {
  identity.currentUser = { uid: "TEST-ONLY-citizen" };
  localStorage.setItem("rescuflow:citizen-push-owner", "TEST-ONLY-citizen");
  const registration = {
    pushManager: {
      getSubscription: async () => ({
        endpoint: "https://fcm.googleapis.com/TEST-ONLY",
      }),
    },
  };
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", { permission: "granted" });
  vi.stubGlobal("navigator", {
    serviceWorker: {
      getRegistration: async () => registration,
      register: async () => registration,
    },
  });
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data: true, error: null }),
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  rpc.mockReset();
});
it("serializes old/new town saves so the latest selected town remains last", async () => {
  let release!: (value: unknown) => void;
  rpc.mockImplementationOnce(() => ({
    abortSignal: () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  }));
  const first = syncCitizenWeatherArea("TEST-ONLY-citizen", "Klang");
  await waitFor(() => expect(rpc).toHaveBeenCalledOnce());
  const next = syncCitizenWeatherArea("TEST-ONLY-citizen", "Kajang");
  expect(rpc).toHaveBeenCalledOnce();
  release({ data: true, error: null });
  await Promise.all([first, next]);
  expect(rpc).toHaveBeenLastCalledWith(
    "set_citizen_weather_area",
    expect.objectContaining({ p_area: "Kajang", p_uid: "TEST-ONLY-citizen" }),
  );
});
it("does not save for another UID or an account that changed", async () => {
  expect(await syncCitizenWeatherArea("another-user", "Klang")).toBe(false);
  identity.currentUser = null;
  expect(await syncCitizenWeatherArea("TEST-ONLY-citizen", "Klang")).toBe(
    false,
  );
  expect(rpc).not.toHaveBeenCalled();
});
it("reports failed persistence and permits a later retry", async () => {
  rpc.mockImplementationOnce(() => ({
    abortSignal: async () => ({ data: null, error: { message: "offline" } }),
  }));
  await expect(
    syncCitizenWeatherArea("TEST-ONLY-citizen", "Klang"),
  ).rejects.toThrow(/could not be saved/);
  expect(await syncCitizenWeatherArea("TEST-ONLY-citizen", "Klang")).toBe(true);
});
it("releases the serialized queue after a hung device preflight and ignores its late result", async () => {
  vi.useFakeTimers();
  let finish!: (value: unknown) => void;
  const registration = {
    pushManager: {
      getSubscription: async () => ({
        endpoint: "https://fcm.googleapis.com/TEST-ONLY",
      }),
    },
  };
  const getRegistration = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValue(registration);
  vi.stubGlobal("navigator", {
    serviceWorker: { getRegistration, register: async () => registration },
  });
  const old = syncCitizenWeatherArea("TEST-ONLY-citizen", "Klang");
  const failure = expect(old).rejects.toThrow(/timed out/i);
  await vi.advanceTimersByTimeAsync(8_000);
  await failure;
  expect(await syncCitizenWeatherArea("TEST-ONLY-citizen", "Kajang")).toBe(
    true,
  );
  finish(registration);
  await Promise.resolve();
  await Promise.resolve();
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenLastCalledWith(
    "set_citizen_weather_area",
    expect.objectContaining({ p_area: "Kajang" }),
  );
  vi.useRealTimers();
});
