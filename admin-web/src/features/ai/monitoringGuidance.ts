import type { EvidenceCheck } from "./EvidenceReview";

export function hasSupportingMonitoring(checks: EvidenceCheck[]): boolean {
  return checks.some((check) =>
    check.kind !== "location" && check.status === "supporting" &&
    check.coverage?.usable === true && check.coverage.sources.length > 0 &&
    Date.parse(check.coverage.valid_until) > Date.parse(check.coverage.checked_at) &&
    check.coverage.sources.every((source) => Number.isFinite(Date.parse(source.timestamp)) &&
      Date.parse(source.timestamp) <= Date.parse(check.coverage!.checked_at) + 120_000),
  );
}
