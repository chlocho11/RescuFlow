// Tests for Saved Message Assessment.
import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { rpc } }));

const exportPath = process.env.RESCUFLOW_MESSAGE_REVIEW_EXPORT;
it.skipIf(!exportPath)(
  "renders the message-only worker result returned by the authorised database read",
  async () => {
    const { original, assessment } = JSON.parse(
      readFileSync(exportPath!, "utf8"),
    );
    expect(assessment.provenance.extraction_contract).toBe(
      "message-extraction-v1",
    );
    expect(original.people).toBe(4);
    rpc.mockReturnValue({
      abortSignal: async () => ({ data: assessment, error: null }),
    });
    render(
      <AssessmentPanel
        reference="synthetic-message-export"
        report={original}
      />,
    );
    expect(
      await screen.findByText(assessment.assessment.summary),
    ).toBeVisible();
    expect(screen.getByText("Knee to waist")).toBeVisible();
    expect(screen.queryByText("Within selected range")).toBeNull();
    expect(screen.getByText(original.extraHelp.join(", "))).toBeVisible();
    await userEvent.click(screen.getByText("View original message"));
    expect(screen.getByText(original.description)).toBeVisible();
  },
);
