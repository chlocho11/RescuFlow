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
  expect(screen.getByText(/may support the report but cannot confirm it/)).toBeVisible();
  expect(screen.getByText("AI-suggested action:")).toBeVisible();
  expect(screen.getByText(/Contact the citizen if possible/)).toBeVisible();
});

it("does not call a report false when monitoring does not confirm it", () => {
  render(<AiAssistedReview checks={[{ ...rainfall, status: "insufficient" }]} aiState="ready" />);
  expect(screen.getByText(/Local flooding may still occur/)).toBeVisible();
  expect(screen.queryByText(/false|fake/i)).toBeNull();
});

it("uses rule-based advice when AI and monitoring are unavailable", () => {
  render(<AiAssistedReview checks={[]} aiState="unavailable" />);
  expect(screen.getByText(/AI analysis unavailable/)).toBeVisible();
  expect(screen.getByText(/does not establish whether the report is true/)).toBeVisible();
  expect(screen.queryByText("AI-suggested action:")).toBeNull();
});
