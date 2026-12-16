// Tests for First Set Recorded.
import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";
import { parseAssessment } from "./assessmentData";
import first from "../../../../dev-mocks/first-01-saved-message.json";
import second from "../../../../dev-mocks/first-02-saved-live.json";
import third from "../../../../dev-mocks/first-03-saved-retry.json";
import fourth from "../../../../dev-mocks/first-04-saved-live.json";

vi.mock("../../../../user-web/src/lib/supabase", () => ({
  supabase: { rpc: vi.fn() },
}));

it.each([
  ["FIRST-01", first, "4"],
  ["FIRST-02", second, "3"],
  ["FIRST-03", third, "2"],
  ["FIRST-04", fourth, "3"],
] as const)(
  "renders captured %s through the normal Admin card",
  async (id, saved, count) => {
    // Handles source for this feature.
    const source = async () => parseAssessment(saved.assessment);
    render(
      <AssessmentPanel
        reference={id}
        source={source}
        report={saved.original}
      />,
    );
    expect(
      await screen.findByText(saved.assessment.assessment.summary),
    ).toBeVisible();
    const details = within(
      screen.getByRole("region", { name: "Case details" }),
    );
    expect(details.getByText(count)).toBeVisible();
    if (id === "FIRST-01")
      expect(details.getByText(saved.original.waterLevel)).toBeVisible();
    if (id === "FIRST-03")
      expect(details.getByText(saved.original.location.address)).toBeVisible();
    if (id === "FIRST-04") {
      expect(
        screen.getByRole("region", { name: "Cleaned message" }),
      ).toHaveTextContent(/no one is hurt/i);
      const depth = details.getByText("Water depth").closest("div")!;
      expect(within(depth).getByText("Not sure")).toBeVisible();
    }
  },
);
