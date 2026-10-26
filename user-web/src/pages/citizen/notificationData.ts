// Page contract only. Future services must authorise private rescue notifications
// and read receipts server-side; actorUid is identity context, not permission.
export type NotificationRecord = {
  id: string; kind: "warning" | "rescue"; title: string; detail: string;
  at: string; read: boolean; area?: string; related?: string; sample?: boolean;
};
export type NotificationSnapshot = { status: "ready" | "unavailable"; records: NotificationRecord[] };
export type NotificationContext = { actorUid?: string; signal: AbortSignal };
export interface NotificationSource {
  load(context: NotificationContext): Promise<NotificationSnapshot>;
  markRead(id: string, context: NotificationContext): Promise<void>;
}
// No production fixtures, synthetic profile or fake persistent read receipt.
export const notificationSource: NotificationSource = {
  async load(context) {
    if (import.meta.env.DEV) {
      const { publicNotificationSource } = await import("../../dev/previewNotifications");
      return publicNotificationSource.load(context);
    }
    return { status: "unavailable", records: [] };
  },
  async markRead(id, context) {
    if (import.meta.env.DEV) {
      const { publicNotificationSource } = await import("../../dev/previewNotifications");
      return publicNotificationSource.markRead(id, context);
    }
    throw new Error("Read status could not be saved.");
  },
};
export function notificationTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-MY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" }).format(date) + " MYT" : "Time unavailable";
}

