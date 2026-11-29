import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { rpc } }));

// Supply the synthetic reviewer's RPC export from the local database check.
const exportPath = process.env.RESCUFLOW_TEST_REVIEW_EXPORT;
it.skipIf(!exportPath)("renders the saved worker result in the Admin assessment panel", async () => {
  const { original, assessment } = JSON.parse(readFileSync(exportPath!, "utf8"));
  expect(original.description).toContain("Tolong, sini habe 8ppl");
  expect(assessment.provenance.prompt_version).toBe("sos-v2");
  rpc.mockReturnValue({ abortSignal: async () => ({ data: assessment, error: null }) });
  render(<AssessmentPanel reference="synthetic-review-export" report={original} />);
  const count = await screen.findByText("6 or 8 · Confirm count");
  await userEvent.click(count);
  expect(screen.getByText("Form selection: 6")).toBeVisible();
  expect(screen.getByText("Citizen message: 8")).toBeVisible();
  expect(screen.getByText(assessment.assessment.summary)).toBeVisible();
  await userEvent.click(screen.getByText("View original message"));
  expect(screen.getByText(original.description)).toBeVisible();
});
