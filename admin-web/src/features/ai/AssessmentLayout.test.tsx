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
  const coverage = screen.getByRole("heading", { name: "Monitoring context" });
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
  expect(screen.getByText("Official warning")).toBeVisible();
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
  expect(screen.getByRole("heading", { name: "Monitoring context" })).toBeVisible();
  expect(
    await screen.findByText(
      /AI assessment unavailable because processing failed/,
    ),
  ).toBeVisible();
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.getByRole("button", { name: "Retry loading" })).toBeEnabled();
  expect(screen.queryByRole("region", { name: "Cleaned message" })).toBeNull();
  await userEvent.click(screen.getByText("View original message"));
  expect(screen.getByText(captured.original.description)).toBeVisible();
});

it("shows the short SOS review layout and keeps original details at the bottom", async () => {
  const source = async () => parseAssessment(captured.assessment);
  render(
    <AssessmentPanel
      reference="TEST-review-layout"
      source={source}
      report={captured.original}
      priority={{ level: "high" }}
      reviewLayout
      attachments={<p>TEST original image preview</p>}
    />,
  );

  await screen.findByText(captured.assessment.assessment.summary);
  expect(
    screen.getByRole("heading", { name: "AI-cleaned message" }),
  ).toBeVisible();
  const cleaned = screen.getByRole("region", { name: "Cleaned message" });
  const priority = screen.getByRole("region", { name: "Priority assessment" });
  const details = screen.getByRole("region", { name: "Case details" });
  const monitoring = screen.getByRole("region", { name: "Monitoring context" });
  const original = screen.getByText("View original submitted details");
  const ordered = [cleaned, priority, details, monitoring, original];
  for (let index = 1; index < ordered.length; index++) {
    expect(
      ordered[index - 1].compareDocumentPosition(ordered[index]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  }
  expect(within(priority).getByText("High Risk")).toBeVisible();
  expect(screen.queryByRole("region", { name: "Resource review" })).toBeNull();
  expect(screen.queryByRole("progressbar")).toBeNull();

  await userEvent.click(original);
  expect(screen.getByText(captured.original.description)).toBeVisible();
  expect(screen.getByText("TEST original image preview")).toBeVisible();
});

it("keeps original details and retry available when concise review AI analysis fails", async () => {
  render(
    <AssessmentPanel
      reference="TEST-review-failed"
      source={async () => ({ state: "failed" })}
      report={captured.original}
      reviewLayout
    />,
  );

  expect(
    await screen.findByText(
      "AI-cleaned message is unavailable. Review the submitted details below.",
    ),
  ).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Retry AI analysis" }),
  ).toBeEnabled();
  await userEvent.click(
    screen.getByText("View original submitted details"),
  );
  expect(screen.getByText(captured.original.description)).toBeVisible();
});
