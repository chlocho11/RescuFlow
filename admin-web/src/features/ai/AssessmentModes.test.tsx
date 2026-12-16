// Tests for Assessment Modes.
import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";
import { parseAssessment } from "./assessmentData";
import captured from "../../../../dev-mocks/first-02-saved-live.json";
vi.mock("../../../../user-web/src/lib/supabase", () => ({
  supabase: { rpc: vi.fn() },
}));
vi.mock("./SavedDataComparison", () => ({
  SavedDataComparison: ({ sourceOptions }: { sourceOptions: ReactNode }) => (
    <section>
      <p>Controlled saved-data comparison</p>
      <details>
        <summary>Sources</summary>
        {sourceOptions}
      </details>
    </section>
  ),
}));
it("lets Admin select a test comparison without overwriting the report-time assessment", async () => {
  const source = vi.fn(async () => parseAssessment(captured.assessment));
  render(
    <AssessmentPanel
      reference="TEST-modes"
      source={source}
      report={captured.original}
      initialEvidenceMode="saved"
    />,
  );
  await screen.findByText(captured.assessment.assessment.summary);
  expect(screen.getByText("Controlled saved-data comparison")).toBeVisible();
  await userEvent.click(screen.getByText("Sources"));
  expect(
    screen.getByRole("button", { name: "Monitoring sources" }),
  ).toHaveAttribute("aria-pressed", "true");
  await userEvent.click(screen.getByRole("button", { name: "At submission" }));
  expect(screen.queryByText("Controlled saved-data comparison")).toBeNull();
  expect(
    screen.getByRole("progressbar", { name: "Evidence coverage" }),
  ).toHaveAttribute("aria-valuenow", "0");
  await userEvent.click(screen.getByText("Show details"));
  await userEvent.click(screen.getByText("Sources and dates"));
  await userEvent.click(
    screen.getByRole("button", { name: "Monitoring sources" }),
  );
  expect(screen.getByText("Controlled saved-data comparison")).toBeVisible();
  expect(source).toHaveBeenCalledTimes(1);
  expect(
    screen.getByText(captured.assessment.assessment.summary),
  ).toBeVisible();
});

it("keeps independent monitoring sources reachable after AI assessment failure", async () => {
  const source = vi.fn(async () => ({ state: "failed" as const }));
  render(
    <AssessmentPanel
      reference="TEST-failed-source"
      source={source}
      report={captured.original}
    />,
  );
  await screen.findByText(
    /AI assessment unavailable because processing failed/,
  );
  await userEvent.click(screen.getByText("Show details"));
  await userEvent.click(screen.getByText("Sources and dates"));
  await userEvent.click(
    screen.getByRole("button", { name: "Monitoring sources" }),
  );
  expect(screen.getByText("Controlled saved-data comparison")).toBeVisible();
  expect(source).toHaveBeenCalledTimes(1);
});
