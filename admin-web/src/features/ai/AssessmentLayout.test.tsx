// Tests for Assessment Layout.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";
import { parseAssessment } from "./assessmentData";
import captured from "../../../../dev-mocks/first-02-saved-live.json";

vi.mock("../../../../user-web/src/lib/supabase", () => ({
  supabase: { rpc: vi.fn() },
}));

it("shows one case card, evidence disclosure and cleaned message in review order", async () => {
  // Handles source for this feature.
  const source = async () => parseAssessment(captured.assessment);
  render(
    <AssessmentPanel
      reference="TEST-layout"
      source={source}
      report={captured.original}
    />,
  );
  await screen.findByText(captured.assessment.assessment.summary);
  const analysis = screen.getByRole("region", { name: "Case details" });
  const coverage = screen.getByRole("progressbar", {
    name: "Evidence coverage",
  });
  const review = screen.getByRole("region", { name: "Resource review" });
  const message = screen.getByRole("region", { name: "Cleaned message" });
  expect(
    analysis.compareDocumentPosition(coverage) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    coverage.compareDocumentPosition(review) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    review.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(within(analysis).getByText("3")).toBeVisible();
  await userEvent.click(screen.getByText("Show details"));
  expect(screen.getByText("Flood context and sources")).toBeVisible();
  await userEvent.click(within(message).getByText("View original message"));
  expect(
    within(message).getByText(captured.original.description),
  ).toBeVisible();
});

it("keeps actual zero coverage and original report available after AI failure", async () => {
  const source = async () => ({ state: "failed" as const });
  render(
    <AssessmentPanel
      reference="TEST-failed"
      source={source}
      report={captured.original}
    />,
  );
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  expect(
    await screen.findByText(
      /AI assessment unavailable because processing failed/,
    ),
  ).toBeVisible();
  expect(screen.getByText("0%")).toBeVisible();
  expect(screen.getByRole("button", { name: "Retry loading" })).toBeEnabled();
  expect(screen.queryByRole("region", { name: "Cleaned message" })).toBeNull();
  await userEvent.click(screen.getByText("View original message"));
  expect(screen.getByText(captured.original.description)).toBeVisible();
});
