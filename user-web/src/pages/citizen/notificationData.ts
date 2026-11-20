import { auth } from "../../lib/firebase";
import { trackingSource } from "./trackingData";
import type { TrackingSnapshot } from "./trackingData";

export type NotificationRecord = {
  id: string; kind: "warning" | "rescue"; title: string; detail: string;
  at: string; read: boolean; area?: string; related?: string; sample?: boolean;
};
export type NotificationSnapshot = { status: "ready" | "unavailable"; records: NotificationRecord[] };
export type NotificationContext = { actorUid?: string; signal: AbortSignal };
export interface NotificationSource {
  load(context: NotificationContext): Promise<NotificationSnapshot>;
  markRead(id: string, context: NotificationContext): Promise<void>;
  subscribe?(context: NotificationContext, next: (snapshot: NotificationSnapshot) => void): () => void;
}
const rescueMessages: Record<string, string> = {
  Approved: "Your SOS was approved.",
  Assigned: "A Volunteer accepted your SOS.",
  "En route": "Your Volunteer is en route.",
  "Assistance in progress": "Assistance is in progress.",
  Completed: "Your rescue mission was marked completed.",
};
const readKey = (uid: string, id: string) => `rescuflow:rescue-alert-read:${uid}:${id}`;

async function publicWarnings(context: NotificationContext): Promise<NotificationRecord[]> {
  if (!import.meta.env.DEV) return [];
  const { publicNotificationSource } = await import("../../dev/previewNotifications");
  return (await publicNotificationSource.load(context)).records;
}

async function rescueNotifications(context: NotificationContext & { actorUid: string }, snapshot: TrackingSnapshot): Promise<NotificationSnapshot> {
  const warnings = await publicWarnings(context);
  return {
    status: snapshot.status,
    records: [...warnings, ...snapshot.records.flatMap(request => request.history.flatMap(event => {
      const title = rescueMessages[event.label];
      if (!title || !event.at) return [];
      const id = `rescue-${request.reference}-${event.label.toLowerCase().replaceAll(" ", "-")}`;
      let read = false;
      try { read = localStorage.getItem(readKey(context.actorUid, id)) === "1"; } catch { /* Storage may be disabled. */ }
      return [{ id, kind: "rescue" as const, title, detail: request.title, at: event.at, read }];
    }))],
  };
}

export const notificationSource: NotificationSource = {
  async load(context) {
    if (context.actorUid) return rescueNotifications({ ...context, actorUid: context.actorUid }, await trackingSource.load(context));
    if (import.meta.env.DEV) return { status: "ready", records: await publicWarnings(context) };
    return { status: "unavailable", records: [] };
  },
  async markRead(id, context) {
    if (id.startsWith("rescue-") && context.actorUid && auth.currentUser?.uid === context.actorUid && !context.signal.aborted) {
      localStorage.setItem(readKey(context.actorUid, id), "1");
      return;
    }
    if (import.meta.env.DEV) {
      const { publicNotificationSource } = await import("../../dev/previewNotifications");
      return publicNotificationSource.markRead(id, context);
    }
    throw new Error("Read status could not be saved.");
  },
  subscribe(context, next) {
    const { actorUid } = context;
    if (!actorUid || !trackingSource.subscribe) return () => {};
    return trackingSource.subscribe(context, snapshot => {
      void rescueNotifications({ ...context, actorUid }, snapshot).then(next).catch(() => {});
    });
  },
};
export function notificationTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-MY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" }).format(date) + " MYT" : "Time unavailable";
}

