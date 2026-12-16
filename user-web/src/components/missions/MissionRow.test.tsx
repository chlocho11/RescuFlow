// Tests for Mission Row.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { Status } from "../../../../dev-mocks/scenario";
import { seed } from "../../../../dev-mocks/scenario";
import { MissionRow } from "./MissionRow";

describe("Volunteer assignment rows", () => {
  it.each<Status>([
    "Assigned",
    "En route",
    "Assistance in progress",
    "Completed",
  ])("exposes %s in the list before the mission is opened", (status) => {
    const request = { ...seed().requests[0], status, volunteerId: "V-018" };
    render(
      <MemoryRouter>
        <MissionRow request={request} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link")).toHaveTextContent(status);
  });
});
