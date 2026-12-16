// Tests for Assessment Fallback.
import { AssessmentPanel } from "../../../../admin-web/src/features/ai/AssessmentPanel";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AssessmentFallback } from "../../../../admin-web/src/features/ai/AssessmentFallback";
it("provides labelled form-based guidance while preserving uncertainty and original text", () => {
  render(
    <AssessmentFallback
      report={{
        description: "tolong 3 ppl",
        people: 3,
        emergency: "Trapped by floodwater",
        waterLevel: "Not sure",
        extraHelp: ["Child"],
      }}
    />,
  );
  expect(
    screen.getByRole("region", { name: "Safety reminders" }),
  ).toBeVisible();
  expect(screen.getByText(/beyond your training/)).toBeVisible();
  expect(screen.getByText(/children and people/)).toBeVisible();
  expect(screen.queryByText(/Cleaned message|100%/)).not.toBeInTheDocument();
});

vi.mock("../../lib/supabase", () => ({ supabase: {} }));
it.each(["failed", "unavailable"] as const)(
  "normal assessment panel supplies fallback after %s without inventing cleanup",
  async (state) => {
    const report = {
      description: "tolong 3 ppl",
      people: 3,
      emergency: "Trapped by floodwater",
      waterLevel: "Not sure",
      extraHelp: ["Child"],
    };
    render(
      <AssessmentPanel
        reference="TEST-ONLY"
        report={report}
        initialEvidenceMode="live"
        source={async () => ({ state, error_code: "invalid_output" })}
      />,
    );
    expect(
      await screen.findByRole("region", { name: "Safety reminders" }),
    ).toBeVisible();
    expect(screen.getByText("tolong 3 ppl")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Cleaned message" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
  },
);

vi.mock(
  "../../../../admin-web/src/features/ai/savedEvidenceComparison",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../../admin-web/src/features/ai/savedEvidenceComparison")
      >();
    return {
      ...actual,
      savedComparisonSource: async () => ({
        rainfall: null,
        water: null,
        warnings: null,
      }),
    };
  },
);
it("loads real monitoring comparison independently when AI processing failed", async () => {
  const report = {
    description: "tolong",
    people: 3,
    emergency: "Trapped by floodwater",
    waterLevel: "Not sure",
    extraHelp: [],
    location: {
      confirmed: true,
      address: "Klang",
      point: { lat: 3.044, lng: 101.445 },
    },
  };
  render(
    <AssessmentPanel
      reference="TEST-ONLY-monitoring"
      report={report}
      source={async () => ({ state: "failed", error_code: "invalid_output" })}
    />,
  );
  expect(await screen.findByText("25%")).toBeInTheDocument();
  expect(
    screen.getByText("1 of 4 inputs available for comparison"),
  ).toBeInTheDocument();
});
