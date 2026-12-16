// Logic and data helpers for citizen Push.
import { supabase } from "./supabase";
import { auth } from "./firebase";
import { selectedForecastArea } from "../pages/citizen/selectedForecastArea";
import type { HomeArea } from "../pages/citizen/homeAreas";

// Shared origin-root worker also covers the Admin application's /admin basename.
const workerPath = "/citizen-push-worker.js";
const publicKey = import.meta.env.VITE_CITIZEN_PUSH_VAPID_PUBLIC_KEY?.trim();
const deviceOwnerKey = "rescuflow:citizen-push-owner";
const deviceRoleKey = "rescuflow:push-role";
export type AppPushRole = "citizen" | "volunteer" | "admin";
let preferenceSequence = 0;
let preferenceWrite: Promise<unknown> = Promise.resolve();
let workerUpgrade: Promise<ServiceWorkerRegistration> | undefined;

// Handles bounded Weather Preflight for this feature.

async function boundedWeatherPreflight<T>(operation: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error("Weather notification setup timed out. Please retry."),
            ),
          8_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

// Handles supports Citizen Push for this feature.
export function supportsCitizenPush() {
  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

// Handles citizen Push Configured for this feature.
export const citizenPushConfigured = !!publicKey;

// Handles citizen Push Enabled for this feature.
export async function citizenPushEnabled(uid: string, role?: AppPushRole) {
  if (
    !supportsCitizenPush() ||
    Notification.permission !== "granted" ||
    localStorage.getItem(deviceOwnerKey) !== uid
  )
    return false;
  if (role && (localStorage.getItem(deviceRoleKey) ?? "citizen") !== role)
    return false;
  const registration = await boundedWeatherPreflight(
    navigator.serviceWorker.getRegistration(workerPath),
  );
  return !!(await boundedWeatherPreflight(
    Promise.resolve(registration?.pushManager.getSubscription()),
  ));
}

// Handles save Device for this feature.

async function saveDevice(
  uid: string,
  subscription: PushSubscription,
  enabled: boolean,
  role: AppPushRole,
) {
  const { endpoint, keys } = subscription.toJSON();
  const args = {
    p_uid: uid,
    p_endpoint: endpoint,
    p_p256dh: keys?.p256dh,
    p_auth: keys?.auth,
    p_enabled: enabled,
  };
  let { data, error } = await supabase
    .rpc("set_app_push_device", { ...args, p_role: role })
    .abortSignal(AbortSignal.timeout(5_000));
  if (
    role === "citizen" &&
    (error?.code === "PGRST202" || error?.code === "42883")
  ) {
    ({ data, error } = await supabase
      .rpc("set_citizen_push_device", args)
      .abortSignal(AbortSignal.timeout(5_000)));
  }
  if (error || data !== enabled)
    throw new Error("Could not save notification settings. Please try again.");
}

// Handles enable Citizen Push for this feature.
export async function enableCitizenPush(
  uid: string,
  role: AppPushRole = "citizen",
  area?: HomeArea,
) {
  if (auth.currentUser?.uid !== uid)
    throw new Error("Sign in again to enable notifications.");
  if (!publicKey || !supportsCitizenPush())
    throw new Error("Push notifications are unavailable in this browser.");
  if (role === "admin" && !area)
    throw new Error("Select a notification town first.");
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error(
      "Allow notifications in your browser settings and try again.",
    );
  }
  const registration = await boundedWeatherPreflight(
    navigator.serviceWorker.register(workerPath, { scope: "/" }),
  );
  await boundedWeatherPreflight(navigator.serviceWorker.ready);
  const existing = await boundedWeatherPreflight(
    registration.pushManager.getSubscription(),
  );
  const subscription =
    existing ??
    (await boundedWeatherPreflight(
      registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: publicKey,
      }),
    ));
  try {
    if (auth.currentUser?.uid !== uid)
      throw new Error("Sign in again to enable notifications.");
    await saveDevice(uid, subscription, true, role);
    if (auth.currentUser?.uid !== uid) {
      await subscription.unsubscribe();
      throw new Error("Sign in again to enable notifications.");
    }
  } catch (error) {
    if (!existing) await subscription.unsubscribe().catch(() => {});
    throw error;
  }
  localStorage.setItem(deviceOwnerKey, uid);
  localStorage.setItem(deviceRoleKey, role);
  await syncCitizenWeatherArea(uid, area ?? selectedForecastArea(null));
  if (auth.currentUser?.uid !== uid)
    throw new Error("Sign in again to enable notifications.");
  window.dispatchEvent(new Event("rescuflow:push-enabled"));
}

// Handles sync Citizen Weather Area for this feature.
export function syncCitizenWeatherArea(
  uid: string,
  area: HomeArea,
): Promise<boolean> {
  const sequence = ++preferenceSequence;
  // Serialize writes; an older RPC cannot finish after a newer town preference.
  const task = preferenceWrite
    .catch(() => {})
    .then(async () => {
      if (sequence !== preferenceSequence) return false;
      return await saveWeatherArea(uid, area, sequence);
    });
  preferenceWrite = task;
  return task;
}

// Handles save Weather Area for this feature.

async function saveWeatherArea(uid: string, area: HomeArea, sequence: number) {
  const subscription = await boundedWeatherPreflight(
    (async () => {
      if (
        auth.currentUser?.uid !== uid ||
        !(await citizenPushEnabled(uid)) ||
        sequence !== preferenceSequence
      )
        return null;
      // Bound browser setup separately from the issued RPC. A timed-out preflight
      // can finish later but cannot write a stale town or hold the command queue.
      workerUpgrade ??= boundedWeatherPreflight(
        navigator.serviceWorker.register(workerPath, { scope: "/" }),
      ).catch((error) => {
        workerUpgrade = undefined;
        throw error;
      });
      await workerUpgrade;
      const registration =
        await navigator.serviceWorker.getRegistration(workerPath);
      return await registration?.pushManager.getSubscription();
    })(),
  );
  if (
    !subscription ||
    auth.currentUser?.uid !== uid ||
    sequence !== preferenceSequence
  )
    return false;
  const { data, error } = await supabase
    .rpc("set_citizen_weather_area", {
      p_uid: uid,
      p_endpoint: subscription.endpoint,
      p_area: area,
    })
    .abortSignal(AbortSignal.timeout(5000));
  if (error || data !== true)
    throw new Error(
      "Weather notification town could not be saved. Try enabling notifications again.",
    );
  return true;
}

// Handles disable Citizen Push for this feature.
export async function disableCitizenPush(uid: string, role?: AppPushRole) {
  if (!supportsCitizenPush() || localStorage.getItem(deviceOwnerKey) !== uid)
    return;
  const registration =
    await navigator.serviceWorker.getRegistration(workerPath);
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) {
    const savedRole = localStorage.getItem(deviceRoleKey) as AppPushRole | null;
    try {
      await saveDevice(
        uid,
        subscription,
        false,
        role ?? savedRole ?? "citizen",
      );
    } catch (error) {
      // Settings requires a confirmed server write. Sign-out still removes the
      // browser subscription even if the network is unavailable.
      if (role) throw error;
    }
    await subscription.unsubscribe().catch(() => false);
    localStorage.removeItem(deviceOwnerKey);
    localStorage.removeItem(deviceRoleKey);
  } else {
    localStorage.removeItem(deviceOwnerKey);
    localStorage.removeItem(deviceRoleKey);
  }
}
