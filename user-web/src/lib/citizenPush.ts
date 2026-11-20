import { supabase } from "./supabase";
import { auth } from "./firebase";

const workerPath = `${import.meta.env.BASE_URL}citizen-push-worker.js`;
const publicKey = import.meta.env.VITE_CITIZEN_PUSH_VAPID_PUBLIC_KEY?.trim();
const deviceOwnerKey = "rescuflow:citizen-push-owner";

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
