import { useState } from "react";
import { AdminMissionChat } from "../../../user-web/src/features/admin-mission-chat/AdminMissionChat";

export function MissionContact({ reference }: { reference: string }) {
  const [channel, setChannel] = useState<"citizen" | "volunteer">("citizen");
  return <section className="admin-mission-contact" aria-label="Mission messages">
    <h2>Messages</h2>
    <div className="admin-mission-tabs" aria-label="Message recipient">
      <button type="button" aria-pressed={channel === "citizen"} onClick={() => setChannel("citizen")}>Citizen</button>
      <button type="button" aria-pressed={channel === "volunteer"} onClick={() => setChannel("volunteer")}>Volunteer</button>
    </div>
    <AdminMissionChat key={channel} reference={reference} channel={channel} currentRole="admin" />
  </section>;
}
