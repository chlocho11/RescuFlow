// UI component for Chat.
import { useLocation, useParams } from "react-router";
import { appBackState, pageReturn } from "../../app/navigation";
import { RescueCommunication } from "../../features/rescue-communication/RescueCommunication";
// Handles Chat for this feature.
export function Chat({
  role = "citizen",
}: {
  role?: "citizen" | "volunteer" | "admin";
}) {
  const { id } = useParams();
  const location = useLocation();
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
    <RescueCommunication
      reference={id}
      mode="chat"
      back={{ ...destination, state: appBackState(location.state) }}
    />
  );
}
