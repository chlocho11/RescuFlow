// Tests for Tracking Detail.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { TrackingDetail } from "./TrackingDetail";
import type { TrackingRecord } from "./trackingData";
vi.mock("../../features/rescue-communication/RescueCommunication", () => ({
  RescueCommunication: ({
    reference,
    completed,
  }: {
    reference: string;
    completed?: boolean;
  }) => (
    <section aria-label="Real rescue communication" data-reference={reference}>
      <button>{completed ? "View conversation" : "Message"}</button>
      {completed && <p>Read-only after completion.</p>}
    </section>
  ),
}));
const base: TrackingRecord = {
  reference: "PREVIEW-1",
  title: "Evacuation help",
  area: "Example area",
  submittedAt: "2026-10-25T00:00:00Z",
  status: "Under review",
  original: {
    people: 2,
    emergency: "Evacuation help",
    waterLevel: "Not sure",
    description: "Need help leaving",
    extraHelp: [],
  },
  history: [{ label: "Received", at: "2026-10-25T00:00:00Z" }],
};
it("keeps the request unchanged if cancellation is rejected by the service", async () => {
  const onCancel = vi
    .fn()
    .mockRejectedValue(new Error("Already assigned. Refresh the request."));
  render(<TrackingDetail record={base} onCancel={onCancel} />);
  await userEvent.click(screen.getByRole("button", { name: "Cancel request" }));
  await userEvent.click(
    screen.getByRole("button", { name: "Confirm cancellation" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Already assigned",
  );
  expect(
    screen.getByText("Under review", { selector: ".track-status" }),
  ).toBeInTheDocument();
});
it("never offers cancellation after assignment and keeps completed conversation read-only", async () => {
  render(
    <TrackingDetail
      record={{
        ...base,
        status: "Completed",
        volunteer: { name: "Volunteer A", operationalId: "V-EXAMPLE" },
      }}
      onCancel={vi.fn()}
    />,
  );
  expect(
    screen.queryByRole("button", { name: "Cancel request" }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "View conversation" }),
  );
  expect(screen.getByText("Read-only after completion.")).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});

it("connects assigned communication without requiring a legacy Volunteer projection", () => {
  render(<TrackingDetail record={{ ...base, status: "Assigned" }} />);
  expect(
    screen.getByRole("region", { name: "Real rescue communication" }),
  ).toHaveAttribute("data-reference", base.reference);
  expect(screen.getByRole("button", { name: "Message" })).toBeInTheDocument();
});
