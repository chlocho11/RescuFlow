import type { EvidenceCheck } from "./EvidenceReview";

export function hasSupportingMonitoring(checks: EvidenceCheck[]): boolean {
  return checks.some((check) => check.status === "supporting" && isUsableMonitoring(check));
}

export function isUsableMonitoring(check: EvidenceCheck): boolean {
  return !!(
    check.kind !== "location" &&
    check.coverage?.usable === true && check.coverage.sources.length > 0 &&
    (Date.parse(check.coverage.valid_until) > Date.parse(check.coverage.checked_at) ||
      (check.coverage.valid_until === check.coverage.checked_at && check.coverage.reason === "Latest published observation selected at SOS submission; see source time.")) &&
    check.coverage.sources.every((source) => Number.isFinite(Date.parse(source.timestamp)) &&
      Date.parse(source.timestamp) <= Date.parse(check.coverage!.checked_at))
  );
}
