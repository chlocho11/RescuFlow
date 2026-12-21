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
