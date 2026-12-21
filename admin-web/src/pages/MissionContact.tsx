import { AdminMissionChat } from "../../../user-web/src/features/admin-mission-chat/AdminMissionChat";

export function MissionContact({ reference }: { reference: string }) {
  return (
    <aside className="admin-mission-chats" aria-label="Mission conversations">
      <AdminMissionChat
        reference={reference}
        channel="citizen"
        currentRole="admin"
      />
      <AdminMissionChat
        reference={reference}
        channel="volunteer"
        currentRole="admin"
      />
    </aside>
  );
}
