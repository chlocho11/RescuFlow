// UI component for Rescue Communication.
import { useContext, useEffect, useRef, useState } from "react";
import { ChevronLeft, MessageCircle, Phone, Send } from "lucide-react";
import { Link, useLocation } from "react-router";
import { navigationOrigin } from "../../app/navigation";
import { SessionContext } from "../../app/context";
import {
  conversationSource,
  phoneHref,
  type Conversation,
  type ConversationSource,
} from "./conversationData";
import "./RescueCommunication.css";

type Back = { to: string; label: string; state?: unknown };
type Props = {
  reference: string;
  source?: ConversationSource;
  actorUid?: string;
  mode?: "summary" | "actions" | "chat";
  completed?: boolean;
  back?: Back;
};
const malaysiaDay = new Intl.DateTimeFormat("en-MY", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kuala_Lumpur",
});
const malaysiaTime = new Intl.DateTimeFormat("en-MY", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kuala_Lumpur",
});
// Handles Rescue Communication for this feature.
export function RescueCommunication({
  reference,
  source = conversationSource,
  actorUid,
  mode = "summary",
  completed = false,
  back,
}: Props) {
  const session = useContext(SessionContext);
  const uid = actorUid ?? session?.session?.uid;
  return (
    <CommunicationWorkspace
      key={JSON.stringify([reference, uid])}
      reference={reference}
      source={source}
      uid={uid}
      mode={mode}
      completed={completed}
      back={back}
    />
  );
}
// Handles Communication Workspace for this feature.
function CommunicationWorkspace({
  reference,
  source,
  uid,
  mode,
  completed,
  back,
}: {
  reference: string;
  source: ConversationSource;
  uid?: string;
  mode: "summary" | "actions" | "chat";
  completed: boolean;
  back?: Back;
}) {
  const location = useLocation();
  const [snapshot, setSnapshot] = useState<Conversation>(),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [loadError, setLoadError] = useState(false),
    [attempt, setAttempt] = useState(0);
  const list = useRef<HTMLDivElement | null>(null),
    followLatest = useRef(true);
  const composer = useRef<HTMLFormElement | null>(null),
    input = useRef<HTMLTextAreaElement | null>(null),
    restoreComposerFocus = useRef(false);
  const lastMessage = snapshot?.messages.at(-1)?.id;
  useEffect(() => {
    if (mode !== "chat" || !snapshot || loadError) return;
    // Handles announce for this feature.
    const announce = () => {
      if (!document.hidden)
        window.dispatchEvent(
          new CustomEvent("rescuflow:chat-visible", {
            detail: {
              reference,
              messageIds: snapshot.messages.map((message) => message.id),
            },
          }),
        );
    };
    announce();
    document.addEventListener("visibilitychange", announce);
    return () => {
      document.removeEventListener("visibilitychange", announce);
      window.dispatchEvent(new Event("rescuflow:chat-hidden"));
    };
  }, [snapshot, reference, mode, loadError]);
  useEffect(() => {
    const element = list.current;
    if (element && followLatest.current)
      element.scrollTop = element.scrollHeight;
  }, [lastMessage, mode, loadError]);
  const lifetime = useRef<AbortController | null>(null),
    pending = useRef<{ text: string; id: string } | null>(null);
  const acknowledgedRevision = useRef(0);
  const [questions, setQuestions] = useState<string[]>([]);
  const questionKeys = useRef(new Map<string, string>()),
    sending = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    sending.current = false;
    let timer: number | undefined,
      loading = false;
    // Handles schedule for this feature.
    const schedule = () => {
      window.clearTimeout(timer);
      if (!controller.signal.aborted && document.visibilityState === "visible")
        timer = window.setTimeout(read, 5000);
    };
    // Handles read for this feature.
    async function read() {
      window.clearTimeout(timer);
      if (
        !uid ||
        loading ||
        controller.signal.aborted ||
        document.visibilityState !== "visible"
      )
        return;
      loading = true;
      const startedRevision = acknowledgedRevision.current;
      try {
        const result = await source.load(reference, {
          actorUid: uid,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          // A poll started before a send acknowledgement may contain an older message list.
          // Still apply server permissions immediately; the next poll reconciles messages.
          setSnapshot((previous) =>
            previous && startedRevision !== acknowledgedRevision.current
              ? { ...result, messages: previous.messages }
              : result,
          );
          setLoadError(false);
          if (
            mode === "chat" &&
            !completed &&
            result.actorRole === "volunteer" &&
            result.canSend &&
            source.questions
          ) {
            const available = await source
              .questions(reference, {
                actorUid: uid,
                signal: controller.signal,
              })
              .catch(() => []);
            if (!controller.signal.aborted) setQuestions(available);
          } else setQuestions([]);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSnapshot(undefined);
          setLoadError(true);
        }
      } finally {
        loading = false;
        schedule();
      }
    }
    // Handles resume for this feature.
    const resume = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") void read();
    };
    void read();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [reference, source, uid, attempt, mode, completed]);
  // Handles send for this feature.
  async function send(question?: string) {
    const controller = lifetime.current,
      clean = question ?? text.trim();
    if (
      !uid ||
      !snapshot?.canSend ||
      completed ||
      sending.current ||
      !clean ||
      [...clean].length > 2000 ||
      !controller ||
      controller.signal.aborted
    )
      return;
    let id: string;
    if (question) {
      id = questionKeys.current.get(question) ?? crypto.randomUUID();
      questionKeys.current.set(question, id);
    } else {
      if (!pending.current || pending.current.text !== clean)
        pending.current = { text: clean, id: crypto.randomUUID() };
      id = pending.current.id;
    }
    sending.current = true;
    restoreComposerFocus.current = !!composer.current?.contains(
      document.activeElement,
    );
    setBusy(true);
    setError("");
    try {
      const saved = await source.send(reference, id, clean, {
        actorUid: uid,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      acknowledgedRevision.current += 1;
      setSnapshot(
        (previous) =>
          previous && {
            ...previous,
            messages: [
              ...previous.messages.filter((item) => item.id !== saved.id),
              saved,
            ].slice(-100),
          },
      );
      if (question)
        setQuestions((items) => items.filter((item) => item !== question));
      else {
        pending.current = null;
        setText("");
      }
      followLatest.current = true;
    } catch {
      if (!controller.signal.aborted)
        setError(
          question
            ? "Sending could not be confirmed. Tap the question to retry."
            : "Message could not be confirmed. Your text is kept; retry to check the same send.",
        );
    } finally {
      if (!controller.signal.aborted) {
        sending.current = false;
        setBusy(false);
      }
    }
  }
  const canSend = !completed && !!snapshot?.canSend && !loadError;
  useEffect(() => {
    if (busy || !restoreComposerFocus.current) return;
    restoreComposerFocus.current = false;
    // A keyboard send may leave focus on the disabled button/body. Respect a
    // deliberate move to another control, navigation, or a hidden/completed chat.
    if (
      canSend &&
      document.visibilityState === "visible" &&
      (document.activeElement === document.body ||
        composer.current?.contains(document.activeElement))
    ) {
      input.current?.focus({ preventScroll: true });
    }
  }, [busy, canSend]);
  const phone = canSend ? phoneHref(snapshot?.partner.phone ?? null) : null;
  const partnerRole =
    snapshot?.actorRole === "volunteer" ? "Citizen" : "Volunteer";
  const finished = completed || snapshot?.status === "completed";
  const partnerName =
    snapshot?.partner.name ||
    (snapshot ? `Assigned ${partnerRole}` : "Messages");
  const fallback: Back = {
    to:
      snapshot?.actorRole === "volunteer"
        ? `/volunteer/missions?tab=active&case=${encodeURIComponent(reference)}`
        : "/track",
    label: snapshot?.actorRole === "volunteer" ? "Missions" : "Track",
  };
  const destination = back ?? fallback;
  const origin = navigationOrigin(location);
  const chatState = {
    ...origin,
    returnState:
      snapshot?.actorRole === "citizen" && location.pathname === "/track"
        ? { ...(location.state ?? {}), requestReference: reference }
        : location.state,
  };
  const call = phone && (
    <a
      className="rescue-chat-icon"
      href={phone}
      aria-label={`Call ${partnerRole}`}
      title={`Call ${partnerRole}`}
    >
      <Phone size={21} aria-hidden="true" />
    </a>
  );
  const unavailable = !uid || loadError;
  const availableQuestions =
    snapshot?.actorRole === "volunteer" && canSend
      ? questions.filter(
          (question) =>
            !snapshot.messages.some(
              (message) =>
                message.senderRole === "volunteer" && message.text === question,
            ),
        )
      : [];
  const recovery = unavailable ? (
    <div className="rescue-chat-state" role="status">
      <p>Conversation unavailable.</p>
      {uid && (
        <button
          type="button"
          onClick={() => {
            setAttempt((value) => value + 1);
            setLoadError(false);
            setBusy(false);
          }}
        >
          Retry conversation
        </button>
      )}
    </div>
  ) : !snapshot ? (
    <p className="rescue-chat-state" role="status">
      Loading conversation…
    </p>
  ) : null;
  if (mode !== "chat")
    return (
      <section
        className="rescue-contact-entry"
        aria-label="Rescue communication"
      >
        {recovery || (
          <>
            {mode === "summary" && (
              <div className="rescue-contact-person">
                <strong>{partnerName}</strong>
                <span>{partnerRole}</span>
              </div>
            )}
            <div className="rescue-contact-actions">
              <Link
                className="rescue-contact-message"
                to={`${snapshot?.actorRole === "volunteer" ? "/volunteer" : ""}/chat/${encodeURIComponent(reference)}`}
                state={chatState}
              >
                <MessageCircle size={19} aria-hidden="true" />
                {finished ? "View conversation" : "Message"}
              </Link>
              {call}
            </div>
          </>
        )}
      </section>
    );
  return (
    <section className="rescue-chat-page" aria-label="Rescue communication">
      <header className="rescue-chat-header">
        <Link
          className="rescue-chat-icon"
          to={destination.to}
          state={destination.state}
          aria-label={`Back to ${destination.label}`}
        >
          <ChevronLeft size={26} aria-hidden="true" />
        </Link>
        <div className="rescue-chat-person">
          <h1>{partnerName}</h1>
          {snapshot && <span>{partnerRole}</span>}
        </div>
        {call || <span className="rescue-chat-balance" aria-hidden="true" />}
      </header>
      {recovery || (
        <>
          <div
            className="rescue-message-list"
            ref={list}
            role="log"
            aria-label="Rescue messages"
            aria-live="polite"
            onScroll={() => {
              const element = list.current;
              if (element)
                followLatest.current =
                  element.scrollHeight -
                    element.scrollTop -
                    element.clientHeight <
                  72;
            }}
          >
            {snapshot!.hasOlder && (
              <p className="rescue-chat-history-note">Latest 100 messages</p>
            )}
            {!snapshot!.messages.length && (
              <div className="rescue-chat-empty">
                <MessageCircle size={30} aria-hidden="true" />
                <p>Start a conversation</p>
                <span>
                  Message your assigned {partnerRole.toLowerCase()} here.
                </span>
              </div>
            )}
            {snapshot!.messages.map((item, index, messages) => {
              const day = malaysiaDay.format(new Date(item.at));
              const own = item.senderRole === snapshot!.actorRole;
              return (
                <div className="rescue-message-group" key={item.id}>
                  {(index === 0 ||
                    malaysiaDay.format(new Date(messages[index - 1].at)) !==
                      day) && <p className="rescue-chat-date">{day}</p>}
                  <article
                    className={`rescue-message${own ? " is-own" : ""}`}
                    aria-label={own ? "Your message" : `${partnerRole} message`}
                  >
                    <p>{item.text}</p>
                    <time
                      dateTime={item.at}
                      aria-label={
                        new Intl.DateTimeFormat("en-MY", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: "Asia/Kuala_Lumpur",
                        }).format(new Date(item.at)) + " MYT"
                      }
                    >
                      {malaysiaTime.format(new Date(item.at))}
                    </time>
                  </article>
                </div>
              );
            })}
          </div>
          {!canSend ? (
            <p className="rescue-chat-readonly">
              {finished
                ? "Mission completed · Read-only"
                : "This conversation is read-only."}
            </p>
          ) : (
            <form
              ref={composer}
              className="rescue-chat-composer"
              onSubmit={(event) => {
                event.preventDefault();
                void send();
              }}
            >
              {error && (
                <p className="rescue-chat-error" role="alert">
                  {error}
                </p>
              )}
              {availableQuestions.length > 0 && (
                <div
                  className="rescue-chat-questions"
                  role="group"
                  aria-label="Suggested questions"
                >
                  <strong>Suggested questions</strong>
                  {availableQuestions.map((question) => (
                    <button
                      type="button"
                      key={question}
                      disabled={busy}
                      onClick={() => void send(question)}
                    >
                      <span>{question}</span>
                      <Send size={16} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
              <div className="rescue-chat-compose-row">
                <label className="rescue-chat-sr" htmlFor="rescue-chat-input">
                  Message
                </label>
                <textarea
                  ref={input}
                  id="rescue-chat-input"
                  placeholder="Message…"
                  rows={1}
                  maxLength={2000}
                  required
                  value={text}
                  readOnly={busy}
                  aria-busy={busy}
                  onChange={(event) => setText(event.target.value)}
                />
                <button
                  type="submit"
                  aria-label={busy ? "Sending message" : "Send message"}
                  disabled={busy || !text.trim()}
                  onPointerDown={(event) => {
                    if (
                      event.button === 0 &&
                      document.activeElement === input.current
                    )
                      event.preventDefault();
                  }}
                >
                  <Send size={20} aria-hidden="true" />
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
