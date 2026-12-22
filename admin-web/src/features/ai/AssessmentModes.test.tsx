import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";
import { parseAssessment } from "./assessmentData";
import captured from "../../../../dev-mocks/first-02-saved-live.json";
vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));
vi.mock("lucide-react", () => ({ MapPin: () => null, Users: () => null, Waves: () => null, Droplets: () => null, HandHeart: () => null, Phone: () => null }));
it("shows only the submission assessment without source tabs", async () => {
  render(<AssessmentPanel reference="TEST-single" source={async () => parseAssessment(captured.assessment)} report={captured.original} reviewLayout />);
  expect(await screen.findByRole("region", { name: "Monitoring context" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Saved monitoring" })).toBeNull();
  expect(screen.queryByRole("button", { name: "At SOS submission" })).toBeNull();
});

it("keeps saved monitoring visible with rule-based guidance when AI fails", async () => {
  const failed = parseAssessment({ state: "failed", error_code: "provider_unavailable", evidence_bundle: { checks: [{
    kind: "rainfall", status: "supporting", detail: "12 mm/hour nearby", sources: [],
    coverage: { usable: true, checked_at: "2026-12-01T00:00:00Z", valid_until: "2026-12-01T00:00:00Z",
      reason: "Latest published observation selected at SOS submission; see source time.",
      sources: [{ name: "TEST gauge", timestamp: "2026-11-30T00:00:00Z" }] },
  }] } });
  render(<AssessmentPanel reference="TEST-fallback" source={async () => failed} report={captured.original} reviewLayout />);
  expect(await screen.findByText("AI analysis unavailable. Showing rule-based guidance.")).toBeVisible();
  expect(screen.getByText("Rainfall recorded")).toBeVisible();
  expect(screen.getByText(/may support the report but cannot confirm it/)).toBeVisible();
  expect(screen.queryByText("AI-suggested action")).toBeNull();
});
