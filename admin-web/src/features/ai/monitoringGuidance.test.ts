import { expect, it } from "vitest";
import { hasSupportingMonitoring } from "./monitoringGuidance";
import type { EvidenceCheck } from "./EvidenceReview";

it("requires recorded, usable monitoring rather than a location or missing data", () => {
  const check: EvidenceCheck = { kind: "warning", status: "supporting", detail: "Warning", sources: [], coverage: { usable: true, checked_at: "2026-01-01T00:00:00Z", valid_until: "2026-01-01T01:00:00Z", reason: "Checked", sources: [{ name: "MET", timestamp: "2026-01-01T00:00:00Z" }] } };
  expect(hasSupportingMonitoring([check])).toBe(true);
  expect(hasSupportingMonitoring([{ ...check, kind: "location" }])).toBe(false);
  expect(hasSupportingMonitoring([{ ...check, coverage: undefined }])).toBe(false);
  expect(hasSupportingMonitoring([{ ...check, status: "insufficient" }])).toBe(false);
  expect(hasSupportingMonitoring([{ ...check, coverage: { ...check.coverage!, valid_until: check.coverage!.checked_at } }])).toBe(false);
  expect(hasSupportingMonitoring([{ ...check, kind: "rainfall", coverage: { ...check.coverage!, valid_until: check.coverage!.checked_at, reason: "Latest published observation selected at SOS submission; see source time." } }])).toBe(true);
  expect(hasSupportingMonitoring([{ ...check, coverage: { ...check.coverage!, sources: [{ name: "MET", timestamp: "2026-01-01T02:00:00Z" }] } }])).toBe(false);
});
