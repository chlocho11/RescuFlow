// Logic and data helpers for monitoring Admin Data.
import { auth } from "../../../../user-web/src/lib/firebase";
import { firebaseAccessToken } from "../../../../user-web/src/lib/firebaseAccess";
import { supabase } from "../../../../user-web/src/lib/supabase";
import type {
  MonitoringKind,
  PublishedMonitoring,
} from "../../../../user-web/src/features/monitoring-data/publishedMonitoring";
// Handles Monitoring Command Error for this feature.
export class MonitoringCommandError extends Error {
  status: number;
  retryAfterSeconds: number;
  constructor(message: string, status: number, retryAfterSeconds = 0) {
    super(message);
    this.name = "MonitoringCommandError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
export type Draft = {
  id: string;
  kind: MonitoringKind;
  payload: Record<string, unknown>;
  report: Record<string, unknown>;
  preparedAt: string;
  baseRevision: number;
};
export type MonitoringState = {
  published: PublishedMonitoring[];
  drafts: Draft[];
};
export type Publication = {
  kind: MonitoringKind;
  revision: number;
  publishedAt: string;
  report: Record<string, unknown>;
  alreadyPublished: boolean;
};
export interface MonitoringAdminSource {
  load(uid: string, signal: AbortSignal): Promise<MonitoringState>;
  prepare(
    uid: string,
    kind: MonitoringKind,
    action: "collect" | "import",
    payload: unknown,
    signal: AbortSignal,
  ): Promise<Draft>;
  publish(
    uid: string,
    draftId: string,
    commandId: string,
    signal: AbortSignal,
  ): Promise<Publication>;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Handles owner for this feature.
function owner(uid: string, signal: AbortSignal) {
  if (
    signal.aborted ||
    auth.currentUser?.uid !== uid ||
    !auth.currentUser.emailVerified
  )
    throw Error("Your account changed. Sign in again.");
}
// Handles object for this feature.
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
// Handles kind for this feature.
const kind = (value: unknown) =>
  ["water", "rainfall", "pps"].includes(value as string);
// Handles draft for this feature.
function draft(value: unknown): Draft {
  if (
    !object(value) ||
    typeof value.id !== "string" ||
    !uuid.test(value.id) ||
    !kind(value.kind) ||
    !object(value.payload) ||
    value.payload.schemaVersion !== 1 ||
    !object(value.report) ||
    typeof value.preparedAt !== "string" ||
    !Number.isFinite(Date.parse(value.preparedAt)) ||
    !Number.isSafeInteger(value.baseRevision) ||
    Number(value.baseRevision) < 0
  )
    throw Error("Invalid monitoring preview.");
  return value as Draft;
}
// Handles publication for this feature.
function publication(value: unknown): Publication {
  if (
    !object(value) ||
    !kind(value.kind) ||
    !Number.isSafeInteger(value.revision) ||
    Number(value.revision) < 1 ||
    typeof value.publishedAt !== "string" ||
    !Number.isFinite(Date.parse(value.publishedAt)) ||
    !object(value.report) ||
    typeof value.alreadyPublished !== "boolean"
  )
    throw Error("Publication could not be confirmed.");
  return value as Publication;
}
// Handles command for this feature.
async function command(uid: string, input: unknown, signal: AbortSignal) {
  owner(uid, signal);
  const token = await firebaseAccessToken();
  owner(uid, signal);
  if (!token) throw Error("Sign in again.");
  const body = JSON.stringify(input);
  if (new TextEncoder().encode(body).length > 1048576)
    throw Error("Maximum import size is 1 MB.");
  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/monitoring-admin`,
    {
      method: "POST",
      headers: {
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body,
      signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]),
    },
  );
  owner(uid, signal);
  const text = await response.text();
  if (text.length > 2 * 1048576)
    throw Error("Monitoring response unavailable.");
  const result: unknown = JSON.parse(text);
  owner(uid, signal);
  if (!response.ok) {
    const seconds = Number(
      response.headers.get("Retry-After") ??
        (object(result) ? result.retryAfterSeconds : 0),
    );
    throw new MonitoringCommandError(
      object(result) &&
        typeof result.error === "string" &&
        result.error.length < 300
        ? result.error
        : "Monitoring command unavailable.",
      response.status,
      response.status === 429
        ? Math.min(
            60,
            Math.max(
              1,
              Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60,
            ),
          )
        : 0,
    );
  }
  if (!object(result)) throw Error("Monitoring command unavailable.");
  return result;
}
// Handles admin Monitoring Source for this feature.
export const adminMonitoringSource: MonitoringAdminSource = {
  async load(uid, signal) {
    owner(uid, signal);
    const result = await supabase
      .rpc("get_admin_monitoring_state", { p_uid: uid })
      .abortSignal(AbortSignal.any([signal, AbortSignal.timeout(10000)]));
    owner(uid, signal);
    if (
      result.error ||
      !object(result.data) ||
      !Array.isArray(result.data.published) ||
      !Array.isArray(result.data.drafts) ||
      result.data.published.length > 3 ||
      result.data.drafts.length > 20
    )
      throw Error("Published data could not load.");
    const published = result.data.published.map((row: unknown) => {
      if (
        !object(row) ||
        !kind(row.kind) ||
        !object(row.payload) ||
        !Number.isSafeInteger(row.revision) ||
        typeof row.publishedAt !== "string"
      )
        throw Error("Invalid published data.");
      return row as PublishedMonitoring;
    });
    return { published, drafts: result.data.drafts.map(draft) };
  },
  async prepare(uid, selected, action, payload, signal) {
    const result = await command(
      uid,
      { action, kind: selected, ...(action === "import" ? { payload } : {}) },
      signal,
    );
    const ready = draft(result.draft);
    if (ready.kind !== selected)
      throw Error("Preview does not match the selected dataset.");
    return ready;
  },
  async publish(uid, draftId, commandId, signal) {
    if (!uuid.test(draftId) || !uuid.test(commandId))
      throw Error("Invalid publication command.");
    return publication(
      (await command(uid, { action: "publish", draftId, commandId }, signal))
        .publication,
    );
  },
};
