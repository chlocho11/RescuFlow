import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";
import { parseAssessment } from "./assessmentData";
import captured from "../../../../dev-mocks/first-02-saved-live.json";

vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));

it("puts coverage before analysed content, sources in the evidence rail and review below", async () => {
  const source = async () => parseAssessment(captured.assessment);
  render(<AssessmentPanel reference="TEST-layout" source={source} report={captured.original} />);
  const analysis = await screen.findByRole("region", { name: "Rescue details" });
  const coverage = screen.getByRole("progressbar", { name: "Evidence coverage" });
  const rail = screen.getByRole("complementary", { name: "Evidence details" });
  const review = screen.getByRole("region", { name: "Resource review" });
  expect(coverage.compareDocumentPosition(analysis) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(analysis.compareDocumentPosition(review) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(rail).getByText("Show details")).toBeVisible();
  expect(within(rail).getByText("Flood context and sources")).toBeVisible();
  expect(within(analysis).getByText("3–5 people")).toBeVisible();
  await userEvent.click(within(analysis).getByText("View original message"));
  expect(within(analysis).getByText(captured.original.description)).toBeVisible();
});

it("does not fabricate a coverage percentage before loading or after AI failure", async () => {
  const source = async () => ({ state: "failed" as const });
  render(<AssessmentPanel reference="TEST-failed" source={source} report={captured.original} />);
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(await screen.findByText("AI assessment unavailable. Continue reviewing the original report.")).toBeVisible();
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.getByRole("button", { name: "Refresh assessment" })).toBeEnabled();
});
