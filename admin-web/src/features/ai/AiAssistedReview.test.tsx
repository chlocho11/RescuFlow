import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { AiAssistedReview } from "./AiAssistedReview";
import type { EvidenceCheck } from "./EvidenceReview";

const rainfall: EvidenceCheck = {
  kind: "rainfall", status: "supporting", detail: "Warning rainfall", sources: [],
  coverage: { usable: true, checked_at: "2026-12-01T00:00:00Z", valid_until: "2026-12-01T00:00:00Z",
    reason: "Latest published observation selected at SOS submission; see source time.",
    sources: [{ name: "TEST station", timestamp: "2026-11-30T00:00:00Z" }] },
};

it("shows supporting context and a bounded AI-suggested action", () => {
  render(<AiAssistedReview checks={[rainfall]} action="contact_citizen" aiState="ready" />);
  expect(screen.getByText(/may support the report, but cannot confirm/)).toBeVisible();
  expect(screen.getByText("Nearby rainfall is at warning level.")).toBeVisible();
  expect(screen.getByText("AI-suggested action:")).toBeVisible();
  expect(screen.getByText(/Contact the citizen if possible/)).toBeVisible();
});

it("does not call a report false when monitoring does not confirm it", () => {
  render(<AiAssistedReview checks={[{ ...rainfall, status: "insufficient" }]} aiState="ready" />);
  expect(screen.getByText(/Local flooding may still occur/)).toBeVisible();
  expect(screen.getByText(/Manually review the report/)).toBeVisible();
  expect(screen.queryByText(/false|fake/i)).toBeNull();
});

it("uses rule-based advice when AI and monitoring are unavailable", () => {
  render(<AiAssistedReview checks={[]} aiState="unavailable" />);
  expect(screen.getByText(/AI analysis unavailable/)).toBeVisible();
  expect(screen.getByText(/does not establish whether the report is true/)).toBeVisible();
  expect(screen.queryByText("AI-suggested action:")).toBeNull();
});

it("explains missing warnings and normal nearby readings without calling the report false", () => {
  const coverage = { ...rainfall.coverage!, valid_until: "2026-12-01T01:00:00Z" };
  const checks: EvidenceCheck[] = [
    { ...rainfall, status: "insufficient", detail: "0 mm/hour measured nearby", coverage },
    { ...rainfall, kind: "water_level", status: "insufficient", detail: "0.5 m measured nearby · below station warning level 2 m", coverage },
    { ...rainfall, kind: "warning", status: "insufficient", detail: "No active official warning matched Klang at SOS submission.", coverage },
  ];
  render(<AiAssistedReview checks={checks} aiState="ready" action="review_promptly" />);
  expect(screen.getByText("No rainfall was recorded at the nearby station.")).toBeVisible();
  expect(screen.getByText("The nearby water level is below warning level.")).toBeVisible();
  expect(screen.getByText("No official warning was found for this area.")).toBeVisible();
  expect(screen.getByText(/Manually review the report/)).toBeVisible();
  expect(screen.queryByText("AI-suggested action:")).toBeNull();
});
