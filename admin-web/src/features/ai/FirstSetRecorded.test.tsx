import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";
import { parseAssessment } from "./assessmentData";
import first from "../../../../dev-mocks/first-01-saved-message.json";
import second from "../../../../dev-mocks/first-02-saved-live.json";
import third from "../../../../dev-mocks/first-03-saved-retry.json";
import fourth from "../../../../dev-mocks/first-04-saved-live.json";

vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));

it.each([
  ["FIRST-01", first, "4"],
  ["FIRST-02", second, "3–5 people"],
  ["FIRST-03", third, "2"],
  ["FIRST-04", fourth, "3"],
] as const)("renders captured %s through the normal Admin card", async (id, saved, count) => {
  const source = async () => parseAssessment(saved.assessment);
  render(<AssessmentPanel reference={id} source={source} report={saved.original} />);
  expect(await screen.findByText(saved.assessment.assessment.summary)).toBeVisible();
  const details = within(screen.getByRole("region", { name: "Rescue details" }));
  expect(details.getByText(count)).toBeVisible();
  if (id === "FIRST-01") expect(details.getByText("Within selected range")).toBeVisible();
  if (id === "FIRST-02") expect(details.getByText("Group size differs")).toBeVisible();
  if (id === "FIRST-03") expect(details.getByText("Citizen message: in front of shop M")).toBeVisible();
  if (id === "FIRST-04") {
    expect(details.getByText(/A neighbour reports rising water outside/)).toBeVisible();
    expect(details.getByText(/no one is hurt/)).toBeVisible();
    const depth = details.getByText("Water depth").closest("div")!;
    expect(within(depth).getByText("Unknown")).toBeVisible();
  }
});
