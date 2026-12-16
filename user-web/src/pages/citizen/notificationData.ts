// Logic and data helpers for notification Data.
import { auth } from "../../lib/firebase";
import { trackingSource } from "./trackingData";
import type { TrackingSnapshot } from "./trackingData";

export type NotificationRecord = {
  id: string;
  kind: "warning" | "rescue";
  title: string;
  detail: string;
  at: string;
  read: boolean;
  area?: string;
  related?: string;
  sample?: boolean;
  reference?: string;
};
export type NotificationSnapshot = {
  status: "ready" | "unavailable";
  records: NotificationRecord[];
};
export type NotificationContext = { actorUid?: string; signal: AbortSignal };
export interface NotificationSource {
  load(context: NotificationContext): Promise<NotificationSnapshot>;
  markRead(id: string, context: NotificationContext): Promise<void>;
  subscribe?(
    context: NotificationContext,
    next: (snapshot: NotificationSnapshot) => void,
  ): () => void;
}
const rescueMessages: Record<string, string> = {
  Rejected: "Your SOS was rejected. Review the request for details.",
  Approved: "Your SOS was approved.",
  Assigned: "A Volunteer accepted your SOS.",
  "En route": "Your Volunteer is en route.",
  "Assistance in progress": "Assistance is in progress.",
  Completed: "Your rescue mission was marked completed.",
};
// Handles read Key for this feature.
const readKey = (uid: string, id: string) =>
  `rescuflow:rescue-alert-read:${uid}:${id}`;

// Handles public Warnings for this feature.

async function publicWarnings(
  context: NotificationContext,
): Promise<NotificationRecord[]> {
  if (!import.meta.env.DEV) return [];
  const { publicNotificationSource } =
    await import("../../dev/previewNotifications");
  return (await publicNotificationSource.load(context)).records;
}

// Handles rescue Read Event for this feature.
export const rescueReadEvent = "rescuflow:rescue-alert-read";
// Handles rescue Events From Tracking for this feature.
export function rescueEventsFromTracking(
  snapshot: TrackingSnapshot,
): NotificationSnapshot {
  return {
    status: snapshot.status,
    records:
      snapshot.status !== "ready"
        ? []
        : snapshot.records.flatMap((request) =>
            request.history.flatMap((event) => {
              const title = rescueMessages[event.label];
              if (!title || !event.at) return [];
              const id = `rescue-${request.reference}-${event.label.toLowerCase().replaceAll(" ", "-")}`;
              return [
                {
                  id,
                  kind: "rescue" as const,
                  title,
                  detail: "Rescue status update",
                  reference: request.reference,
                  at: event.at,
                  read: false,
                },
              ];
            }),
          ),
  };
}
// Handles project Rescue Notifications for this feature.
export function projectRescueNotifications(
  uid: string,
  snapshot: TrackingSnapshot,
): NotificationSnapshot {
  const projected = rescueEventsFromTracking(snapshot);
  return {
    ...projected,
    records: projected.records.map((item) => {
      let read = false;
      try {
        read = localStorage.getItem(readKey(uid, item.id)) === "1";
      } catch {
        /* Storage may be disabled. */
      }
      return { ...item, read };
    }),
  };
}
// Handles rescue Notifications for this feature.
async function rescueNotifications(
  context: NotificationContext & { actorUid: string },
  snapshot: TrackingSnapshot,
) {
  return projectRescueNotifications(context.actorUid, snapshot);
}
// Handles notification Source for this feature.
export const notificationSource: NotificationSource = {
  async load(context) {
    if (context.actorUid)
      return rescueNotifications(
        { ...context, actorUid: context.actorUid },
        await trackingSource.load(context),
      );
    if (import.meta.env.DEV)
      return { status: "ready", records: await publicWarnings(context) };
    return { status: "unavailable", records: [] };
  },
  async markRead(id, context) {
    if (
      id.startsWith("rescue-") &&
      context.actorUid &&
      auth.currentUser?.uid === context.actorUid &&
      !context.signal.aborted
    ) {
      localStorage.setItem(readKey(context.actorUid, id), "1");
      window.dispatchEvent(new Event(rescueReadEvent));
      return;
    }
    if (import.meta.env.DEV) {
      const { publicNotificationSource } =
        await import("../../dev/previewNotifications");
      return publicNotificationSource.markRead(id, context);
    }
    throw new Error("Read status could not be saved.");
  },
  subscribe(context, next) {
    const { actorUid } = context;
    if (!actorUid || !trackingSource.subscribe) return () => {};
    return trackingSource.subscribe(context, (snapshot) => {
      void rescueNotifications({ ...context, actorUid }, snapshot)
        .then(next)
        .catch(() => {});
    });
  },
};
// Handles notification Time for this feature.
export function notificationTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat("en-MY", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kuala_Lumpur",
      }).format(date) + " MYT"
    : "Time unavailable";
}
