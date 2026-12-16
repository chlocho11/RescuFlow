// Logic and data helpers for app Notification Data.
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";

export type AppNotificationRole = "citizen" | "volunteer" | "admin";
export type AppNotificationKind =
  | "chat"
  | "mission"
  | "admin_review"
  | "monitoring_water"
  | "monitoring_rainfall"
  | "pps";
export type AppNotification = {
  id: string;
  kind: AppNotificationKind;
  reference: string | null;
  area: string | null;
  severity: "warning" | "danger" | null;
  title: string;
  body: string;
  details: Record<string, unknown>;
  at: string;
  expiresAt: string;
  read: boolean;
};
export type AppNotificationSnapshot = {
  status: "ready" | "unavailable";
  records: AppNotification[];
};
export interface AppNotificationSource {
  load(uid: string, signal: AbortSignal): Promise<AppNotificationSnapshot>;
  markRead(uid: string, ids: string[], signal: AbortSignal): Promise<void>;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const kinds: AppNotificationKind[] = [
  "chat",
  "mission",
  "admin_review",
  "monitoring_water",
  "monitoring_rainfall",
  "pps",
];
// Handles unavailable for this feature.
const unavailable = (): AppNotificationSnapshot => ({
  status: "unavailable",
  records: [],
});
// Handles owner for this feature.
function owner(uid: string, signal: AbortSignal) {
  if (
    signal.aborted ||
    !uid ||
    auth.currentUser?.uid !== uid ||
    !auth.currentUser.emailVerified
  )
    throw Error("Sign in to view notifications.");
}
// Handles parse for this feature.
function parse(value: unknown): AppNotification {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Invalid notification");
  const row = value as Record<string, unknown>;
  if (
    typeof row.id !== "string" ||
    !uuid.test(row.id) ||
    !kinds.includes(row.kind as AppNotificationKind) ||
    !(
      row.reference === null ||
      (typeof row.reference === "string" && uuid.test(row.reference))
    ) ||
    (!["chat", "mission", "admin_review"].includes(row.kind as string) &&
      row.reference !== null) ||
    (["chat", "mission", "admin_review"].includes(row.kind as string) &&
      row.reference === null) ||
    !(
      row.area === null ||
      (typeof row.area === "string" && row.area.length <= 100)
    ) ||
    !(
      row.severity === null ||
      row.severity === "warning" ||
      row.severity === "danger"
    ) ||
    typeof row.title !== "string" ||
    !row.title.trim() ||
    row.title.length > 160 ||
    typeof row.body !== "string" ||
    row.body.length > 500 ||
    typeof row.read !== "boolean" ||
    typeof row.at !== "string" ||
    !Number.isFinite(Date.parse(row.at)) ||
    typeof row.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(row.expiresAt)) ||
    !row.details ||
    typeof row.details !== "object" ||
    Array.isArray(row.details)
  )
    throw Error("Invalid notification");
  return {
    id: row.id,
    kind: row.kind as AppNotificationKind,
    reference: row.reference as string | null,
    area: row.area as string | null,
    severity: row.severity as AppNotification["severity"],
    title: row.title,
    body: row.body,
    details: row.details as Record<string, unknown>,
    at: row.at,
    expiresAt: row.expiresAt,
    read: row.read,
  };
}
// Handles app Notification Source for this feature.
export const appNotificationSource: AppNotificationSource = {
  async load(uid, signal) {
    try {
      owner(uid, signal);
      const result = await supabase
        .rpc("list_app_notifications", { p_uid: uid, p_limit: 100 })
        .abortSignal(AbortSignal.any([signal, AbortSignal.timeout(8000)]));
      owner(uid, signal);
      if (
        result.error ||
        !Array.isArray(result.data) ||
        result.data.length > 100
      )
        return unavailable();
      const records = result.data.map(parse);
      if (new Set(records.map((item) => item.id)).size !== records.length)
        return unavailable();
      return { status: "ready", records };
    } catch {
      return unavailable();
    }
  },
  async markRead(uid, ids, signal) {
    owner(uid, signal);
    const unique = [...new Set(ids)];
    if (!unique.length) return;
    if (unique.length > 100 || !unique.every((id) => uuid.test(id)))
      throw Error("Invalid notification selection");
    const result = await supabase
      .rpc("mark_app_notifications_read", { p_uid: uid, p_ids: unique })
      .abortSignal(AbortSignal.any([signal, AbortSignal.timeout(8000)]));
    owner(uid, signal);
    if (
      result.error ||
      !Number.isInteger(result.data) ||
      result.data < 0 ||
      result.data > unique.length
    )
      throw Error("Notification read state could not be saved.");
  },
};

// Handles notification Destination for this feature.
export function notificationDestination(
  event: AppNotification,
  role: AppNotificationRole,
): string {
  if (event.kind === "chat" && event.reference) {
    const targetRole =
      event.details.recipientRole === "volunteer" ||
      event.details.recipientRole === "citizen"
        ? event.details.recipientRole
        : role;
    return `${targetRole === "volunteer" ? "/volunteer" : ""}/chat/${event.reference}`;
  }
  if (event.kind === "admin_review" && event.reference)
    return `/admin/sos/${event.reference}`;
  if (event.kind === "mission") {
    if (role === "admin")
      return event.reference ? `/admin/sos/${event.reference}` : "/admin/sos";
    return (
      "/volunteer/missions" +
      (event.reference
        ? `?case=${event.reference}&tab=${event.details.status === "approved" ? "available" : "active"}`
        : "")
    );
  }
  return role === "admin"
    ? "/admin/alerts"
    : role === "volunteer"
      ? "/volunteer/alerts"
      : "/alerts";
}
