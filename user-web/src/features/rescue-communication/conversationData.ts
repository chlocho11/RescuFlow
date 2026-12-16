// Logic and data helpers for conversation Data.
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
export type ConversationMessage = {
  id: string;
  senderRole: "citizen" | "volunteer";
  text: string;
  at: string;
};
export type Conversation = {
  reference: string;
  status: "assigned" | "en_route" | "assistance_in_progress" | "completed";
  actorRole: "citizen" | "volunteer";
  canSend: boolean;
  partner: { name: string | null; phone: string | null };
  messages: ConversationMessage[];
  hasOlder: boolean;
};
export type ConversationContext = { actorUid?: string; signal: AbortSignal };
export interface ConversationSource {
  load(reference: string, context: ConversationContext): Promise<Conversation>;
  send(
    reference: string,
    clientId: string,
    text: string,
    context: ConversationContext,
  ): Promise<ConversationMessage>;
  questions?(
    reference: string,
    context: ConversationContext,
  ): Promise<string[]>;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Handles failure for this feature.
const failure = () =>
  new Error("Conversation could not be confirmed. Try again.");
// Handles owner for this feature.
function owner({ actorUid, signal }: ConversationContext) {
  if (
    signal.aborted ||
    !actorUid ||
    auth.currentUser?.uid !== actorUid ||
    !auth.currentUser.emailVerified
  )
    throw failure();
}
// Handles object for this feature.
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw failure();
  return value as Record<string, unknown>;
}
// Handles message for this feature.
function message(value: unknown): ConversationMessage {
  const row = object(value);
  if (
    typeof row.id !== "string" ||
    !uuid.test(row.id) ||
    !["citizen", "volunteer"].includes(row.senderRole as string) ||
    typeof row.text !== "string" ||
    !row.text.trim() ||
    row.text !== row.text.trim() ||
    [...row.text].length > 2000 ||
    typeof row.at !== "string" ||
    !/^\d{4}-\d\d-\d\dT/.test(row.at) ||
    !Number.isFinite(Date.parse(row.at))
  )
    throw failure();
  return {
    id: row.id,
    senderRole: row.senderRole as ConversationMessage["senderRole"],
    text: row.text,
    at: row.at,
  };
}
// Handles conversation for this feature.
function conversation(value: unknown, reference: string): Conversation {
  const row = object(value),
    partner = object(row.partner);
  if (
    row.reference !== reference ||
    !["assigned", "en_route", "assistance_in_progress", "completed"].includes(
      row.status as string,
    ) ||
    !["citizen", "volunteer"].includes(row.actorRole as string) ||
    typeof row.canSend !== "boolean" ||
    (row.status === "completed" && row.canSend) ||
    typeof row.hasOlder !== "boolean" ||
    !Array.isArray(row.messages) ||
    row.messages.length > 100
  )
    throw failure();
  if (
    !(
      partner.name === null ||
      (typeof partner.name === "string" && partner.name.length <= 300)
    ) ||
    !(
      partner.phone === null ||
      (typeof partner.phone === "string" && partner.phone.length <= 100)
    ) ||
    (!row.canSend && partner.phone !== null)
  )
    throw failure();
  const messages = row.messages.map(message);
  if (new Set(messages.map((item) => item.id)).size !== messages.length)
    throw failure();
  return {
    reference,
    status: row.status as Conversation["status"],
    actorRole: row.actorRole as Conversation["actorRole"],
    canSend: row.canSend,
    partner: {
      name: partner.name as string | null,
      phone: partner.phone as string | null,
    },
    messages,
    hasOlder: row.hasOlder,
  };
}
// Handles command for this feature.
async function command(
  name: string,
  args: Record<string, string>,
  context: ConversationContext,
): Promise<unknown> {
  owner(context);
  const controller = new AbortController();
  const signal = AbortSignal.any([context.signal, controller.signal]);
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  let cancel: (() => void) | undefined;
  try {
    const aborted = new Promise<never>((_, reject) => {
      cancel = () => reject(failure());
      signal.addEventListener("abort", cancel, { once: true });
    });
    const result = await Promise.race([
      supabase.rpc(name, args).abortSignal(signal),
      aborted,
    ]);
    owner(context);
    if (signal.aborted || result.error) throw failure();
    return result.data;
  } finally {
    window.clearTimeout(timeout);
    if (cancel) signal.removeEventListener("abort", cancel);
  }
}
// Handles conversation Source for this feature.
export const conversationSource: ConversationSource = {
  async questions(reference, context) {
    if (!uuid.test(reference)) throw failure();
    const result = await command(
      "get_mission_chat_questions",
      { p_reference: reference },
      context,
    );
    if (
      !Array.isArray(result) ||
      result.length > 2 ||
      !result.every(
        (item) =>
          typeof item === "string" && item.trim() && item.length <= 2000,
      )
    )
      throw failure();
    return [...new Set<string>(result)];
  },
  async load(reference, context) {
    if (!uuid.test(reference)) throw failure();
    return conversation(
      await command("sos_conversation", { p_reference: reference }, context),
      reference,
    );
  },
  async send(reference, clientId, text, context) {
    const clean = text.trim();
    if (
      !uuid.test(reference) ||
      !uuid.test(clientId) ||
      !clean ||
      [...clean].length > 2000
    )
      throw failure();
    const result = message(
      await command(
        "send_sos_message",
        { p_reference: reference, p_client_id: clientId, p_text: clean },
        context,
      ),
    );
    if (result.text !== clean) throw failure();
    return result;
  },
};
// Handles phone Href for this feature.
export function phoneHref(value: string | null): string | null {
  if (!value || !/^\+?[\d ()-]+$/.test(value)) return null;
  const phone = value.replace(/[ ()-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? `tel:${phone}` : null;
}
