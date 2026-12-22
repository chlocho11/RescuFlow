// Logic and data helpers for assessment Data.
import { supabase } from "../../../../user-web/src/lib/supabase";

// Handles object for this feature.
export function object(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw Error("Invalid AI response");
  return Object.fromEntries(Object.entries(value));
}
// Handles text for this feature.
export function text(value: unknown, max = 4000): string {
  if (typeof value !== "string" || value.length > max)
    throw Error("Invalid AI text");
  return value;
}
// Handles list for this feature.
export function list<T>(
  value: unknown,
  parse: (item: unknown) => T,
  max = 50,
): T[] {
  if (!Array.isArray(value) || value.length > max)
    throw Error("Invalid AI list");
  return value.map(parse);
}
// Handles texts for this feature.
export const texts = (value: unknown) => list(value, (item) => text(item));
// Handles flag for this feature.
export function flag(value: unknown): boolean {
  if (typeof value !== "boolean") throw Error("Invalid AI flag");
  return value;
}
// Handles count for this feature.
export function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    throw Error("Invalid AI count");
  return value;
}
// Handles timestamp for this feature.
export function timestamp(value: unknown): string {
  const result = text(value, 100);
  if (!Number.isFinite(Date.parse(result))) throw Error("Invalid AI timestamp");
  return result;
}
// Handles nullable Text for this feature.
const nullableText = (value: unknown) => (value === null ? null : text(value));
// Handles nullable Time for this feature.
const nullableTime = (value: unknown) =>
  value === null ? null : timestamp(value);
// Handles citations for this feature.
const citations = (row: Record<string, unknown>) => ({
  evidence_ids: texts(row.evidence_ids),
  excerpts: texts(row.excerpts),
});
// Handles resource for this feature.
export function resource(value: unknown) {
  const row = object(value);
  return {
    resource: text(row.resource),
    reason: text(row.reason),
    ...citations(row),
    confirmation_needed: flag(row.confirmation_needed),
  };
}
// Handles evidence Item for this feature.
function evidenceItem(value: unknown) {
  const row = object(value),
    kind = text(row.kind, 30);
  if (!["rainfall", "river_level", "forecast", "warning"].includes(kind))
    throw Error("Invalid evidence kind");
  if (
    !(
      row.value === null ||
      typeof row.value === "string" ||
      (typeof row.value === "number" && Number.isFinite(row.value))
    )
  )
    throw Error("Invalid evidence value");
  return {
    id: text(row.id, 200),
    kind,
    source: text(row.source),
    observed_at: nullableTime(row.observed_at),
    issued_at: nullableTime(row.issued_at),
    fetched_at: timestamp(row.fetched_at),
    valid_until: nullableTime(row.valid_until),
    value: typeof row.value === "string" ? text(row.value) : row.value,
    unit: nullableText(row.unit),
    scope: nullableText(row.scope),
    historical: row.historical === undefined ? false : flag(row.historical),
  };
}
// Handles coverage Metadata for this feature.
function coverageMetadata(
  value: unknown,
): import("./EvidenceReview").EvidenceCoverage | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const row = value as Record<string, unknown>;
  // Handles date for this feature.
  const date = (time: unknown): time is string =>
    typeof time === "string" &&
    /^\d{4}-\d\d-\d\dT/.test(time) &&
    /(?:Z|[+-]\d\d:\d\d)$/.test(time) &&
    Number.isFinite(Date.parse(time));
  if (
    typeof row.usable !== "boolean" ||
    !date(row.checked_at) ||
    !date(row.valid_until) ||
    (row.usable && Date.parse(row.valid_until) < Date.parse(row.checked_at)) ||
    typeof row.reason !== "string" ||
    !row.reason.trim() ||
    row.reason.length > 4000 ||
    !Array.isArray(row.sources) ||
    row.sources.length > 50 ||
    (row.usable && row.sources.length === 0)
  )
    return;
  const sources: { name: string; timestamp: string }[] = [];
  for (const source of row.sources) {
    if (
      !source ||
      typeof source !== "object" ||
      typeof source.name !== "string" ||
      !source.name.trim() ||
      source.name.length > 4000 ||
      !date(source.timestamp)
    )
      return;
    sources.push({ name: source.name, timestamp: source.timestamp });
  }
  return {
    usable: row.usable,
    checked_at: row.checked_at,
    valid_until: row.valid_until,
    reason: row.reason,
    sources,
  };
}
// Handles parse Evidence Checks for this feature.
export function parseEvidenceChecks(
  value: unknown,
): import("./EvidenceReview").EvidenceCheck[] {
  // Evidence is advisory. Ignore an unreadable check while retaining the validated message.
  if (!Array.isArray(value) || value.length > 4) return [];
  const result: import("./EvidenceReview").EvidenceCheck[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const { kind, status, detail, sources } = entry;
    if (
      kind !== "location" &&
      kind !== "warning" &&
      kind !== "rainfall" &&
      kind !== "water_level"
    )
      continue;
    if (
      status !== "supporting" &&
      status !== "discrepancy" &&
      status !== "insufficient"
    )
      continue;
    if (
      typeof detail !== "string" ||
      !detail.trim() ||
      detail.length > 4000 ||
      !Array.isArray(sources) ||
      sources.length > 50 ||
      !sources.every((s) => typeof s === "string" && s.length <= 4000)
    )
      continue;
    const coverage = coverageMetadata(entry.coverage);
    result.push({
      kind,
      status,
      detail,
      sources,
      ...(coverage ? { coverage } : {}),
    });
  }
  return result;
}
// Handles completed for this feature.
function completed(row: Record<string, unknown>) {
  const ai = object(row.assessment),
    provenance = object(row.provenance),
    usage = object(provenance.token_usage),
    bundle = object(row.evidence_bundle);
  const reviewAction: "review_details" | "contact_citizen" | "review_promptly" | undefined = ai.review_action === "review_details" || ai.review_action === "contact_citizen" || ai.review_action === "review_promptly" ? ai.review_action : undefined;
  const result = {
    assessment_id: text(row.assessment_id, 100),
    input_version: count(row.input_version),
    assessment: {
      summary: text(ai.summary, 6000),
      reported_facts: list(ai.reported_facts, (value) => {
        const item = object(value);
        return {
          field: text(item.field),
          value: text(item.value),
          ...citations(item),
        };
      }),
      conflicts: list(ai.conflicts, (value) => {
        const item = object(value);
        return {
          field: text(item.field),
          description: text(item.description),
          ...citations(item),
        };
      }),
      unknowns: texts(ai.unknowns),
      clarification_questions: texts(ai.clarification_questions),
      context_assessment: list(ai.context_assessment, (value) => {
        const item = object(value);
        return {
          statement: text(item.statement),
          evidence_ids: texts(item.evidence_ids),
        };
      }),
      resource_recommendations: list(ai.resource_recommendations, resource),
      limitations: texts(ai.limitations),
      ...(reviewAction ? { review_action: reviewAction as "review_details" | "contact_citizen" | "review_promptly" } : {}),
    },
    provenance: {
      extraction_contract:
        provenance.extraction_contract === undefined
          ? undefined
          : text(provenance.extraction_contract, 100),
      provider_input_hash:
        provenance.provider_input_hash === undefined
          ? undefined
          : text(provenance.provider_input_hash, 200),
      provider: text(provenance.provider, 100),
      model: text(provenance.model, 200),
      schema_version: text(provenance.schema_version, 100),
      prompt_version: text(provenance.prompt_version, 100),
      input_hash: text(provenance.input_hash, 200),
      evidence_ids: texts(provenance.evidence_ids),
      generated_at: timestamp(provenance.generated_at),
      duration_ms: count(provenance.duration_ms),
      token_usage: {
        input_tokens:
          usage.input_tokens === null ? null : count(usage.input_tokens),
        output_tokens:
          usage.output_tokens === null ? null : count(usage.output_tokens),
        total_tokens:
          usage.total_tokens === null ? null : count(usage.total_tokens),
      },
    },
    evidence_bundle: {
      items: list(bundle.items, evidenceItem),
      limitations: texts(bundle.limitations),
      checks: parseEvidenceChecks(bundle.checks),
    },
    resources_reviewed: flag(row.resources_reviewed),
    evidence_stale: flag(row.evidence_stale),
  };
  const evidenceIds = new Set([
    "report:description",
    ...result.evidence_bundle.items.map((item) => item.id),
  ]);
  const cited = [
    ...result.assessment.reported_facts,
    ...result.assessment.conflicts,
    ...result.assessment.context_assessment,
    ...result.assessment.resource_recommendations,
  ];
  if (
    cited.some((item) => item.evidence_ids.some((id) => !evidenceIds.has(id)))
  )
    throw Error("Unknown AI evidence");
  return result;
}
export type Assessment =
  | {
      state: "queued" | "processing" | "failed" | "unavailable";
      error_code?: string;
      evidence_checks?: import("./EvidenceReview").EvidenceCheck[];
    }
  | ({ state: "succeeded" } & ReturnType<typeof completed>);
// Handles parse Assessment for this feature.
export function parseAssessment(value: unknown): Assessment {
  const row = object(value);
  if (row.state === "succeeded")
    return { state: "succeeded", ...completed(row) };
  const checks = row.evidence_bundle && typeof row.evidence_bundle === "object" && !Array.isArray(row.evidence_bundle)
    ? parseEvidenceChecks((row.evidence_bundle as Record<string, unknown>).checks) : [];
  if (row.state === "queued" || row.state === "processing")
    return { state: row.state, ...(checks.length ? { evidence_checks: checks } : {}) };
  if (row.state === "failed" || row.state === "unavailable") {
    const allowed = [
      "invalid_input",
      "invalid_output",
      "configuration_missing",
      "authentication_failed",
      "provider_timeout",
      "provider_unavailable",
      "service_unavailable",
      "provider_refused",
      "provider_truncated",
    ];
    return {
      state: row.state,
      ...(checks.length ? { evidence_checks: checks } : {}),
      ...(typeof row.error_code === "string" && allowed.includes(row.error_code)
        ? { error_code: row.error_code }
        : {}),
    };
  }
  throw Error("Unknown AI state");
}
// Handles load Assessment for this feature.
export async function loadAssessment(reference: string, signal: AbortSignal) {
  const response = await supabase
    .rpc("get_sos_ai_assessment", { p_reference: reference })
    .abortSignal(signal);
  if (response.error) throw Error("AI assessment unavailable");
  return parseAssessment(response.data);
}
// Handles review Resources for this feature.
export async function reviewResources(
  id: string,
  note: string,
  signal: AbortSignal,
) {
  const response = await supabase
    .rpc("review_sos_ai_resources", {
      p_assessment_id: id,
      p_review_note: note.trim(),
    })
    .abortSignal(signal);
  if (response.error) throw Error("Review unavailable");
  const row = object(response.data);
  if (row.assessment_id !== id || row.resources_reviewed !== true)
    throw Error("Review not confirmed");
  timestamp(row.reviewed_at);
}
