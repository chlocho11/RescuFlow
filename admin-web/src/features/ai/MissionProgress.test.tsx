import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { MissionProgress } from "../../pages/MissionProgress";

it("marks only the confirmed current step and shows no invented timestamps", () => {
  render(<MissionProgress status="en_route" />);
  expect(screen.getByText("En route")).toHaveAttribute("aria-current", "step");
  expect(screen.getByText("Assigned")).toHaveAttribute("data-state", "done");
  expect(screen.getByText("Completed")).toHaveAttribute("data-state", "upcoming");
  expect(document.querySelector("time")).toBeNull();
});
it("shows unavailable for an unknown state", () => {
  render(<MissionProgress status="unknown" />);
  expect(screen.getByText("Mission progress unavailable.")).toBeVisible();
});
