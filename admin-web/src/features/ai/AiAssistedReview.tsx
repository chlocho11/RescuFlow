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
  const supporting = hasSupportingMonitoring(checks);
  const usable = checks.some(isUsableMonitoring);
  const context = supporting
    ? "Nearby warning conditions may support the report, but cannot confirm conditions at the rescue location."
    : usable
      ? "The available data does not confirm the reported flooding. Local flooding may still occur."
      : "Monitoring context is unavailable. This does not establish whether the report is true.";
  function finding(kind: "rainfall" | "water_level" | "warning") {
    const check = checks.find((item) => item.kind === kind);
    if (!check || !isUsableMonitoring(check)) return "Data unavailable.";
    if (check.status === "supporting") {
      if (kind === "warning") return "An official warning applies to this area.";
      const level = /danger threshold reached/i.test(check.detail) ? "danger" : "warning";
      return kind === "rainfall" ? `Nearby rainfall is at ${level} level.` : `A nearby water level is at ${level} level.`;
    }
    if (kind === "warning") return /^No active official warning matched\b/i.test(check.detail) ? "No official warning was found for this area." : "An official warning could not be confirmed.";
    if (kind === "water_level") return /below station warning level/i.test(check.detail) ? "The nearby water level is below warning level." : "The water-level warning threshold is unavailable.";
    if (/^0(?:\.0+)? mm\/hour\b/i.test(check.detail)) return "No rainfall was recorded at the nearby station.";
    return /^\d+(?:\.\d+)? mm\/hour\b/i.test(check.detail) ? "Nearby rainfall is below warning level." : "Rainfall conditions could not be confirmed.";
  }
  const modelAction = supporting && aiState === "ready" && action;
  return <section className="ai-assisted-review" aria-label="AI-assisted review">
    <h2>✨ AI-assisted review</h2>
    {aiState === "pending" && <p>AI analysis is pending. Showing rule-based guidance.</p>}
    {aiState === "unavailable" && <p>AI analysis unavailable. Showing rule-based guidance.</p>}
    <p><strong>Rainfall:</strong> {finding("rainfall")}</p>
    <p><strong>Water level:</strong> {finding("water_level")}</p>
    <p><strong>Official warning:</strong> {finding("warning")}</p>
    <p>{context}</p>
    <p><strong>{modelAction ? "AI-suggested action" : "Suggested action"}:</strong>{" "}
      {modelAction ? actions[modelAction] : "Manually review the report and contact the citizen if possible."}</p>
    <small>Admin makes the final decision.</small>
  </section>;
}
