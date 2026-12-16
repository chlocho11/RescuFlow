// UI component for Volunteer Questions Preview.
import { useState } from "react";
import { RescueCommunication } from "../features/rescue-communication/RescueCommunication";
import type {
  ConversationMessage,
  ConversationSource,
} from "../features/rescue-communication/conversationData";

// Controlled assigned-chat projection of the mixed-language KK pilot case.
// Handles preview Conversation for this feature.
function previewConversation(): ConversationSource {
  const messages = new Map<string, ConversationMessage>();
  const questions = ["How many people need help right now?"];
  return {
    async load(reference) {
      return {
        reference,
        status: "assigned",
        actorRole: "volunteer",
        canSend: true,
        partner: { name: "Citizen · Local preview", phone: null },
        messages: [...messages.values()],
        hasOlder: false,
      };
    },
    async questions() {
      return questions.filter(
        (question) =>
          ![...messages.values()].some((message) => message.text === question),
      );
    },
    async send(_reference, id, text) {
      const message = messages.get(id) ?? {
        id,
        text,
        senderRole: "volunteer",
        at: new Date().toISOString(),
      };
      messages.set(id, message);
      return message;
    },
  };
}

// Handles Volunteer Questions Preview for this feature.
export function VolunteerQuestionsPreview() {
  const [source] = useState(previewConversation);
  return (
    <div className="rf-app rf-volunteer">
      <main className="rf-main">
        <RescueCommunication
          reference="DEMO-KK"
          actorUid="preview-volunteer"
          mode="chat"
          source={source}
          back={{ to: "/dev/preview/volunteer-missions", label: "Missions" }}
        />
      </main>
    </div>
  );
}
