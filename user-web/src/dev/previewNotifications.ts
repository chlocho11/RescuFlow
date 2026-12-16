// Logic and data helpers for preview Notifications.
import type {
  NotificationRecord,
  NotificationSource,
} from "../pages/citizen/notificationData";
// Development-only examples; never use the scenario Citizen's requests as a real UID's records.
// Handles create Notification Preview for this feature.
export function createNotificationPreview(
  includeRescue = false,
): NotificationSource {
  const readByActor = new Map<string, Set<string>>();
  const records: NotificationRecord[] = [
    {
      id: "warning-usj",
      kind: "warning",
      title: "Heavy rain warning",
      detail:
        "Continuous rain may affect low-lying areas around Subang Jaya. Prepare essentials and monitor official instructions.",
      area: "Subang Jaya",
      at: "2026-10-26T08:45:00+08:00",
      related: "Valid until 12:00 MYT",
      read: false,
      sample: true,
    },
    ...(includeRescue
      ? [
          {
            id: "preview-assigned",
            kind: "rescue" as const,
            title: "Volunteer assigned",
            detail:
              "A Volunteer has been assigned to your rescue request. Check Track for the latest confirmed progress.",
            at: "2026-10-25T16:40:00+08:00",
            reference: "PREVIEW-1",
            related: "Request PREVIEW-1",
            read: false,
            sample: true,
          },
          {
            id: "preview-received",
            kind: "rescue" as const,
            title: "Rescue request received",
            detail:
              "Your request has been received and is awaiting Admin review. A Volunteer has not been assigned yet.",
            at: "2026-10-25T16:30:00+08:00",
            reference: "PREVIEW-1",
            related: "Request PREVIEW-1",
            read: true,
            sample: true,
          },
        ]
      : []),
  ];
  return {
    async load({ actorUid, signal }) {
      signal.throwIfAborted();
      const read = readByActor.get(actorUid || "guest");
      return {
        status: "ready",
        records: records.map((item) => ({
          ...item,
          read: item.read || !!read?.has(item.id),
        })),
      };
    },
    async markRead(id, { actorUid, signal }) {
      signal.throwIfAborted();
      if (!records.some((item) => item.id === id))
        throw new Error("Notification unavailable.");
      const key = actorUid || "guest",
        read = readByActor.get(key) || new Set<string>();
      read.add(id);
      readByActor.set(key, read);
    },
  };
}
// Handles public Notification Source for this feature.
export const publicNotificationSource = createNotificationPreview();
