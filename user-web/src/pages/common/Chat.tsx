// UI component for Chat.
import { Link, useLocation, useParams } from "react-router";
import { useState } from "react";
import { appBackState, pageReturn } from "../../app/navigation";
import { RescueCommunication } from "../../features/rescue-communication/RescueCommunication";
import { AdminMissionChat } from "../../features/admin-mission-chat/AdminMissionChat";
import "./Chat.css";
// Handles Chat for this feature.
export function Chat({
  role = "citizen",
}: {
  role?: "citizen" | "volunteer" | "admin";
}) {
  const { id } = useParams();
  const location = useLocation();
  const [conversation, setConversation] = useState<"rescue" | "admin">("rescue");
  if (role === "admin" || !id)
    return (
      <p role="status">
        Conversation unavailable. Citizen and assigned Volunteer only.
      </p>
    );
  const fallback =
    role === "volunteer"
      ? `/volunteer/missions?tab=active&case=${encodeURIComponent(id)}`
      : "/track";
  const destination = pageReturn(
    location.state,
    fallback,
    role === "volunteer" ? "Missions" : "Track",
  );
  return (
    <div className="mission-chat-switch">
      <div className="mission-chat-tabs" role="group" aria-label="Conversation">
        <button type="button" aria-pressed={conversation === "rescue"} onClick={() => setConversation("rescue")}>{role === "volunteer" ? "Citizen" : "Volunteer"}</button>
        <button type="button" aria-pressed={conversation === "admin"} onClick={() => setConversation("admin")}>Admin</button>
      </div>
      {conversation === "rescue" ? <RescueCommunication reference={id} mode="chat" back={{ ...destination, state: appBackState(location.state) }} /> : <><Link className="mission-chat-back" to={destination.to} state={appBackState(location.state)}>Back to {destination.label}</Link><AdminMissionChat reference={id} channel={role} currentRole={role} /></>}
    </div>
  );
}
