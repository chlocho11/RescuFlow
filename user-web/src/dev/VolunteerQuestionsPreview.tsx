import { useState } from "react";
import { useSearchParams } from "react-router";
import examples from "../../../dev-mocks/kk-landmarks.json";
import { RescueCommunication } from "../features/rescue-communication/RescueCommunication";
import type { ConversationMessage, ConversationSource } from "../features/rescue-communication/conversationData";

// Controlled assigned-chat projection of the mixed-language KK pilot case.
function previewConversation(landmark: keyof typeof examples): ConversationSource {
  const messages = new Map<string, ConversationMessage>();
  const questions = ["How many people need help right now?", examples[landmark].question];
  return {
    async load(reference) {
      return { reference, status: "assigned", actorRole: "volunteer", canSend: true,
        partner: { name: "Citizen · Local preview", phone: null }, messages: [...messages.values()], hasOlder: false };
    },
    async questions() {
      return questions.filter(question => ![...messages.values()].some(message => message.text === question));
    },
    async send(_reference, id, text) {
      const message = messages.get(id) ?? { id, text, senderRole: "volunteer", at: new Date().toISOString() };
      messages.set(id, message);
      return message;
    },
  };
}

export function VolunteerQuestionsPreview() {
  const [params, setParams] = useSearchParams();
  const value = params.get("landmark");
  const landmark = value === "one" || value === "multiple" ? value : "none";
  return <div className="rf-app rf-volunteer"><main className="rf-main">
    <label className="rf-preview-notice">Simulated landmark search
      <select value={landmark} onChange={event => setParams({ landmark: event.target.value })}>
        <option value="one">One nearby branch</option>
        <option value="multiple">Multiple branches</option>
        <option value="none">No match</option>
      </select>
    </label>
    <PreviewChat key={landmark} landmark={landmark} />
  </main></div>;
}

function PreviewChat({ landmark }: { landmark: keyof typeof examples }) {
  const [source] = useState(() => previewConversation(landmark));
  return <RescueCommunication reference="DEMO-KK" actorUid="preview-volunteer" mode="chat" source={source}
    back={{ to: "/dev/preview/volunteer-missions", label: "Missions" }} />;
}
