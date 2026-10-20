import { Send } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router";
import { timeLabel } from "../../../../dev-mocks/scenario";
import { useScenario,useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import { Empty,Heading } from "../../components/ui";

export function Chat({
  role = "citizen",
}: {
  role?: "citizen" | "volunteer" | "admin";
}) {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const [text, setText] = useState("");
  const r = s.requests.find((r) => r.id === id);
  if (
    !r ||
    !r.volunteerId ||
    (role === "citizen" && r.citizenId !== "C-001") ||
    (role === "volunteer" && r.volunteerId !== "V-018")
  )
    return (
      <Empty title="Chat is not available">
        Communication opens only for an assigned rescue.
      </Empty>
    );
  const readOnly = role === "admin" || r.status === "Completed";
  return (
    <MobilePage title="Messages" back={role==="volunteer"?`/volunteer/missions/${id}`:`/requests/${id}`} backLabel="Rescue" desktop={role==="admin"}>
      <div className={role==="admin"?undefined:"ios-conversation"}>
      {role==="admin" && <Heading
        title={`Mission chat · ${r.id}`}
        subtitle={
          readOnly
            ? "Read-only communication record"
            : "Citizen and assigned Volunteer only"
        }
        back={
          role === "admin"
            ? `/missions/${id}`
            : role === "volunteer"
              ? `/volunteer/missions/${id}`
              : `/requests/${id}`
        }
      />}
      {role!=="admin" && <div className="ios-conversation-person"><span>{role==="citizen"?s.volunteers.find(v=>v.id===r.volunteerId)?.name.slice(0,1):s.profiles.citizen.name.slice(0,1)}</span><h2>{role==="citizen"?s.volunteers.find(v=>v.id===r.volunteerId)?.name:s.profiles.citizen.name}</h2><p>{r.id} · {readOnly?"Read-only record":"Assigned rescue conversation"}</p></div>}
      <div className="rf-chat" aria-live="polite">
        {s.messages.filter((m) => m.requestId === id).length === 0 && (
          <p className="rf-note">
            No messages yet. Share concise information needed for this rescue.
          </p>
        )}
        {s.messages
          .filter((m) => m.requestId === id)
          .map((m) => (
            <article
              key={m.id}
              className={`rf-message ${m.author === role ? "own" : ""}`}
            >
              <strong>
                {m.author === "citizen"
                  ? s.profiles.citizen.name
                  : s.volunteers.find((v) => v.id === r.volunteerId)?.name}
              </strong>
              <p>{m.text}</p>
              <small>{timeLabel(m.time)} MYT</small>
            </article>
          ))}
      </div>
      {readOnly ? (
        <p className="rf-note">
          {role === "admin"
            ? "Admin monitors this conversation without participating."
            : "This mission is complete. Messages are read-only."}
        </p>
      ) : (
        <form
          className="rf-chat-compose"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run({ type: "message", id: r.id, author: role, text }))
              setText("");
          }}
        >
          <label className="rf-sr" htmlFor="chat-message">
            Message
          </label>
          <input
            id="chat-message"
            required
            maxLength={2000}
            placeholder="Write a message"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="rf-button primary" aria-label="Send message">
            <Send size={19} />
          </button>
        </form>
      )}
      </div>
    </MobilePage>
  );
}
