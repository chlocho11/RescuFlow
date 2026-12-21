import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import "./AdminMissionChat.css";

type Channel = "citizen" | "volunteer";
type Role = "admin" | Channel;
type Message = { id: string; senderRole: Role; text: string; at: string };
type Snapshot = { canSend: boolean; messages: Message[] };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseMessage(value: unknown, channel: Channel): Message {
  if (!value || typeof value !== "object") throw Error("Invalid message");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id) || !["admin", channel].includes(String(row.senderRole)) || typeof row.text !== "string" || !row.text.trim() || row.text.length > 2000 || typeof row.at !== "string" || !Number.isFinite(Date.parse(row.at))) throw Error("Invalid message");
  return { id: row.id, senderRole: row.senderRole as Role, text: row.text, at: row.at };
}

/** Each channel is separately authorized by the server. */
export function AdminMissionChat({ reference, channel, currentRole }: { reference: string; channel: Channel; currentRole: Role }) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const pending = useRef<{ id: string; text: string } | undefined>(undefined);
  const generation = useRef(0);
  useEffect(() => {
    const controller = new AbortController(); let loading = false;
    generation.current++; setSnapshot(undefined); setError(""); setText(""); setBusy(false); pending.current = undefined;
    const load = async () => {
      if (loading || controller.signal.aborted || document.hidden) return;
      loading = true;
      try {
        const { data, error: issue } = await supabase.rpc("admin_mission_chat_read", { p_reference: reference, p_channel: channel }).abortSignal(controller.signal);
        if (issue || !data || data.reference !== reference || data.channel !== channel || data.actorRole !== currentRole || typeof data.canSend !== "boolean" || !Array.isArray(data.messages) || data.messages.length > 100) throw Error("Unavailable");
        const messages = data.messages.map((item: unknown) => parseMessage(item, channel));
        if (!controller.signal.aborted) { setSnapshot({ canSend: data.canSend, messages }); setError(""); }
      } catch { if (!controller.signal.aborted) { setSnapshot(undefined); setError("Conversation unavailable. Try again."); } }
      finally { loading = false; }
    };
    void load(); const timer = window.setInterval(load, 5000);
    window.addEventListener("online", load); document.addEventListener("visibilitychange", load);
    return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener("online", load); document.removeEventListener("visibilitychange", load); };
  }, [reference, channel, currentRole, revision]);
  async function send() {
    const clean = text.trim();
    if (busy || !snapshot?.canSend || !clean || clean.length > 2000) return;
    if (!pending.current || pending.current.text !== clean) pending.current = { id: crypto.randomUUID(), text: clean };
    const attempt = pending.current; const current = generation.current; setBusy(true); setError("");
    try {
      const { data, error: issue } = await supabase.rpc("admin_mission_chat_send", { p_reference: reference, p_channel: channel, p_client_id: attempt.id, p_text: attempt.text });
      if (issue) throw Error("Send failed");
      const sent = parseMessage(data, channel);
      if (generation.current !== current) return;
      setSnapshot((previous) => previous ? { ...previous, messages: previous.messages.some((item) => item.id === sent.id) ? previous.messages : [...previous.messages, sent] } : previous);
      pending.current = undefined; setText("");
    } catch { if (generation.current === current) setError("Message could not be confirmed. Retry to send the same message."); }
    finally { if (generation.current === current) setBusy(false); }
  }
  return <section className="admin-mission-chat" aria-label={`${channel} conversation`}>
    <h3>{channel === "citizen" ? "Citizen" : "Volunteer"} conversation</h3>
    {error && <p role="alert">{error}</p>}
    {!snapshot ? <button type="button" onClick={() => setRevision((value) => value + 1)}>Retry conversation</button> : <>
      <div className="admin-mission-chat-messages" aria-live="polite">{snapshot.messages.length ? snapshot.messages.map((message) => <p key={message.id}><strong>{message.senderRole === currentRole ? "You" : message.senderRole === "admin" ? "Admin" : message.senderRole === "citizen" ? "Citizen" : "Volunteer"}</strong><span>{message.text}</span><time dateTime={message.at}>{new Date(message.at).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })} MYT</time></p>) : <p>No messages yet.</p>}</div>
      {snapshot.canSend ? <form onSubmit={(event) => { event.preventDefault(); void send(); }}><label>Message<textarea value={text} maxLength={2000} onChange={(event) => setText(event.target.value)} disabled={busy} /></label><button type="submit" disabled={busy || !text.trim()}>Send</button></form> : <p>Conversation is read-only.</p>}
    </>}
  </section>;
}
