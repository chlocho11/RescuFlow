import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { MissionProgress } from "../../../admin-web/src/pages/MissionProgress";

it("shows the assigned Volunteer name above mission progress", () => {
  render(
    <MissionProgress
      status="en_route"
      volunteerName="Test Volunteer"
    />,
  );

  expect(screen.getByText("Volunteer:")).toBeVisible();
  expect(screen.getByText("Test Volunteer")).toBeVisible();
});

it("shows a clear fallback while the Volunteer name is unavailable", () => {
  render(<MissionProgress status="assigned" />);

  expect(screen.getByText("Volunteer:")).toBeVisible();
  expect(screen.getByText("Name unavailable")).toBeVisible();
});
