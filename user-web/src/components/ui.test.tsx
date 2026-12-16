// Tests for ui.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { seed, transition } from "../../../dev-mocks/scenario";
import { Timeline } from "./ui";

describe("rescue progress presentation", () => {
  it("distinguishes the recorded current stage from future stages without inventing timestamps", () => {
    const scenario = transition(seed(), {
      type: "claim",
      id: "RF-1025",
      volunteerId: "V-018",
    });
    const request = scenario.requests.find((r) => r.id === "RF-1025")!;
    const { container } = render(<Timeline request={request} />);
    expect(container.querySelector('[aria-current="step"]')).toHaveTextContent(
      "Assigned",
    );
    const upcoming = screen.getByText("En route").closest("li")!;
    expect(within(upcoming).getByText("Not reached")).toBeInTheDocument();
    expect(upcoming.querySelector("time")).toBeNull();
    expect(container.querySelectorAll("time")).toHaveLength(
      request.events.length,
    );
  });
  it("does not suggest further progress for a completed request", () => {
    render(
      <Timeline request={seed().requests.find((r) => r.id === "RF-1023")!} />,
    );
    expect(screen.queryByText("Not reached")).not.toBeInTheDocument();
  });
});
