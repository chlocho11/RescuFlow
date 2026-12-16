// Tests for Assessment Failure Code.
import { expect, it, vi } from "vitest";
import { parseAssessment } from "../../../../admin-web/src/features/ai/assessmentData";
vi.mock("../../lib/supabase", () => ({ supabase: {} }));
it("retains only recognised failure codes and drops arbitrary error details", () => {
  expect(
    parseAssessment({ state: "failed", error_code: "invalid_output" }),
  ).toEqual({ state: "failed", error_code: "invalid_output" });
  expect(
    parseAssessment({ state: "failed", error_code: "PRIVATE SECRET" }),
  ).toEqual({ state: "failed" });
  expect(
    parseAssessment({ state: "queued", error_code: "invalid_output" }),
  ).toEqual({ state: "queued" });
});
