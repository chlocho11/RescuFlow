import type { EvidenceCheck } from "./EvidenceReview";
import { hasSupportingMonitoring, isUsableMonitoring } from "./monitoringGuidance";

type Action = "review_details" | "contact_citizen" | "review_promptly";
const actions: Record<Action, string> = {
  review_details: "Review the report and evidence before deciding.",
  contact_citizen: "Contact the citizen if possible to clarify the situation.",
  review_promptly: "Review this report promptly and clarify any missing details.",
};

export function AiAssistedReview({ checks, action, aiState }: {
  checks: EvidenceCheck[]; action?: Action; aiState: "ready" | "pending" | "unavailable";
}) {
  const kinds = checks.filter((check) => check.status === "supporting" && isUsableMonitoring(check))
    .map((check) => check.kind === "warning" ? "official warnings" : check.kind === "rainfall" ? "rainfall" : "water levels");
  const supporting = hasSupportingMonitoring(checks);
  const usable = checks.some(isUsableMonitoring);
  const context = supporting
    ? `Nearby monitoring recorded warning conditions for ${[...new Set(kinds)].join(", ")}. This may support the report but cannot confirm it.`
    : usable
      ? "Available monitoring does not confirm warning conditions. Local flooding may still occur."
      : "Monitoring context is unavailable. This does not establish whether the report is true.";
  return <section className="ai-assisted-review" aria-label="AI-assisted review">
    <h2>✨ AI-assisted review</h2>
    {aiState === "pending" && <p>AI analysis is pending. Showing rule-based guidance.</p>}
    {aiState === "unavailable" && <p>AI analysis unavailable. Showing rule-based guidance.</p>}
    <p>{context}</p>
    <p><strong>{aiState === "ready" && action ? "AI-suggested action" : "Suggested action"}:</strong>{" "}
      {action && aiState === "ready" ? actions[action] : "Review the report and contact the citizen if clarification is needed."}</p>
    <small>Monitoring summary uses fixed rules; the Admin makes the decision.</small>
  </section>;
}
