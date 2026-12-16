// Logic and data helpers for resource Data.
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";

export type MissionResource = {
  resource: string;
  reason: string;
  confirmationNeeded: true;
};
export type MissionResourceSnapshot =
  | { state: "unavailable" }
  | {
      state: "reviewed";
      assessmentId: string;
      resources: MissionResource[];
      reviewedAt: string;
      generatedAt: string;
      limitations: string[];
      stale: boolean;
    };
export type ResourceContext = { actorUid?: string; signal: AbortSignal };
export interface MissionResourceSource {
  load(
    reference: string,
    context: ResourceContext,
  ): Promise<MissionResourceSnapshot>;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const categories = new Set([
  "Water rescue team",
  "Medical support",
  "Mobility assistance",
  "Evacuation transport",
  "Personal flotation devices",
]);
// Handles failure for this feature.
const failure = () => new Error("Preparation guidance could not be confirmed.");
// Handles owner for this feature.
function owner({ actorUid, signal }: ResourceContext) {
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
// Handles text for this feature.
function text(value: unknown, max: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw failure();
  return value;
}
// Handles texts for this feature.
function texts(value: unknown, max: number, itemMax: number): string[] {
  if (!Array.isArray(value) || value.length > max) throw failure();
  return value.map((item) => text(item, itemMax));
}
// Handles timestamp for this feature.
function timestamp(value: unknown): string {
  const result = text(value, 100);
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(
      result,
    ) ||
    !Number.isFinite(Date.parse(result)) ||
    Date.parse(result) > Date.now() + 120_000
  )
    throw failure();
  return result;
}
// Handles parse Resource Snapshot for this feature.
export function parseResourceSnapshot(value: unknown): MissionResourceSnapshot {
  const row = object(value);
  if (row.state === "unavailable") {
    if (
      row.assessment_id !== null ||
      row.reviewed_at !== null ||
      !Array.isArray(row.resources) ||
      row.resources.length
    )
      throw failure();
    return { state: "unavailable" };
  }
  if (
    row.state !== "succeeded" ||
    typeof row.assessment_id !== "string" ||
    !uuid.test(row.assessment_id) ||
    typeof row.evidence_stale !== "boolean" ||
    !Array.isArray(row.resources) ||
    row.resources.length > 12
  )
    throw failure();
  const reviewedAt = timestamp(row.reviewed_at),
    generatedAt = timestamp(row.generated_at);
  if (Date.parse(reviewedAt) < Date.parse(generatedAt)) throw failure();
  const resources = row.resources.map((value) => {
    const item = object(value),
      resource = text(item.resource, 160),
      reason = text(item.reason, 1200);
    if (
      !categories.has(resource) ||
      item.confirmation_needed !== true ||
      !texts(item.evidence_ids, 20, 160).length ||
      !texts(item.excerpts, 20, 1200).length
    )
      throw failure();
    // The Volunteer projection needs preparation guidance, not private analysis
    // fields or another copy of the original report excerpts.
    return { resource, reason, confirmationNeeded: true as const };
  });
  return {
    state: "reviewed",
    assessmentId: row.assessment_id,
    resources,
    reviewedAt,
    generatedAt,
    stale: row.evidence_stale,
    limitations: texts(row.limitations, 20, 1200),
  };
}
// Handles resource Source for this feature.
export const resourceSource: MissionResourceSource = {
  async load(reference, context) {
    owner(context);
    if (!uuid.test(reference)) throw failure();
    const controller = new AbortController(),
      signal = AbortSignal.any([context.signal, controller.signal]);
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    let cancel: (() => void) | undefined;
    try {
      const aborted = new Promise<never>((_, reject) => {
        cancel = () => reject(failure());
        signal.addEventListener("abort", cancel, { once: true });
      });
      const result = await Promise.race([
        supabase
          .rpc("get_mission_ai_resources", { p_reference: reference })
          .abortSignal(signal),
        aborted,
      ]);
      owner(context);
      if (signal.aborted || result.error) throw failure();
      return parseResourceSnapshot(result.data);
    } finally {
      window.clearTimeout(timeout);
      if (cancel) signal.removeEventListener("abort", cancel);
    }
  },
};
