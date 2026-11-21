import { supabase } from "./supabase";
import { auth } from "./firebase";
import { selectedForecastArea } from '../pages/citizen/selectedForecastArea';
import type { HomeArea } from '../pages/citizen/homeAreas';

const workerPath = `${import.meta.env.BASE_URL}citizen-push-worker.js`;
const publicKey = import.meta.env.VITE_CITIZEN_PUSH_VAPID_PUBLIC_KEY?.trim();
const deviceOwnerKey = "rescuflow:citizen-push-owner";
let preferenceSequence = 0;
let preferenceWrite: Promise<unknown> = Promise.resolve();
let workerUpgrade: Promise<ServiceWorkerRegistration> | undefined;

async function boundedWeatherPreflight<T>(operation: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Weather notification setup timed out. Please retry.')), 8_000);
    })]);
  } finally { clearTimeout(timer); }
}

export function supportsCitizenPush() {
  return window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export const citizenPushConfigured = !!publicKey;

export async function citizenPushEnabled(uid: string) {
  if (!supportsCitizenPush() || Notification.permission !== "granted" || localStorage.getItem(deviceOwnerKey) !== uid) return false;
  const registration = await navigator.serviceWorker.getRegistration(workerPath);
  return !!(await registration?.pushManager.getSubscription());
}

async function saveDevice(uid: string, subscription: PushSubscription, enabled: boolean) {
  const { endpoint, keys } = subscription.toJSON();
  const { data, error } = await supabase.rpc("set_citizen_push_device", {
    p_uid: uid, p_endpoint: endpoint, p_p256dh: keys?.p256dh, p_auth: keys?.auth, p_enabled: enabled,
  }).abortSignal(AbortSignal.timeout(5_000));
  if (error || data !== enabled) throw new Error("Could not save notification settings. Please try again.");
}

export async function enableCitizenPush(uid: string) {
  if (!publicKey || !supportsCitizenPush()) throw new Error("Push notifications are unavailable in this browser.");
  if (await Notification.requestPermission() !== "granted") {
    throw new Error("Allow notifications in your browser settings and try again.");
  }
  await navigator.serviceWorker.register(workerPath);
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription = existing ?? await registration.pushManager.subscribe({
    userVisibleOnly: true, applicationServerKey: publicKey,
  });
  try {
    if (auth.currentUser?.uid !== uid) throw new Error("Sign in again to enable notifications.");
    await saveDevice(uid, subscription, true);
    if (auth.currentUser?.uid !== uid) {
      await subscription.unsubscribe();
      throw new Error("Sign in again to enable notifications.");
    }
  } catch (error) {
    if (!existing) await subscription.unsubscribe().catch(() => {});
    throw error;
  }
  localStorage.setItem(deviceOwnerKey, uid);
  await syncCitizenWeatherArea(uid, selectedForecastArea(null));
  window.dispatchEvent(new Event('rescuflow:push-enabled'));
}

export function syncCitizenWeatherArea(uid: string, area: HomeArea): Promise<boolean> {
  const sequence = ++preferenceSequence;
  // Serialize writes; an older RPC cannot finish after a newer town preference.
  const task = preferenceWrite.catch(() => {}).then(async () => {
    if (sequence !== preferenceSequence) return false;
    return await saveWeatherArea(uid, area, sequence);
  });
  preferenceWrite = task;
  return task;
}

async function saveWeatherArea(uid: string, area: HomeArea, sequence: number) {
  const subscription = await boundedWeatherPreflight((async () => {
    if (auth.currentUser?.uid !== uid || !await citizenPushEnabled(uid) || sequence !== preferenceSequence) return null;
    // Bound browser setup separately from the issued RPC. A timed-out preflight
    // can finish later but cannot write a stale town or hold the command queue.
    workerUpgrade ??= boundedWeatherPreflight(navigator.serviceWorker.register(workerPath))
      .catch(error => { workerUpgrade = undefined; throw error; });
    await workerUpgrade;
    const registration = await navigator.serviceWorker.getRegistration(workerPath);
    return await registration?.pushManager.getSubscription();
  })());
  if (!subscription || auth.currentUser?.uid !== uid || sequence !== preferenceSequence) return false;
  const { data, error } = await supabase.rpc('set_citizen_weather_area', {
    p_uid: uid, p_endpoint: subscription.endpoint, p_area: area,
  }).abortSignal(AbortSignal.timeout(5000));
  if (error || data !== true) throw new Error('Weather notification town could not be saved. Try enabling notifications again.');
  return true;
}

export async function disableCitizenPush(uid: string) {
  if (!supportsCitizenPush() || localStorage.getItem(deviceOwnerKey) !== uid) return;
  const registration = await navigator.serviceWorker.getRegistration(workerPath);
  const subscription = await registration?.pushManager.getSubscription();
  if (subscription) {
    await subscription.unsubscribe();
    localStorage.removeItem(deviceOwnerKey);
    void saveDevice(uid, subscription, false).catch(() => {});
  } else {
    localStorage.removeItem(deviceOwnerKey);
  }
}
