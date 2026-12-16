// Tests for Original Case Details.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import fixture from "../../../../dev-mocks/panic-review.json";
import { CaseDetails, type ReviewReport } from "./MessageReview";

const report: ReviewReport = {
  description: "TEST ONLY five people near the shop",
  people: 3,
  emergency: "Evacuation",
  waterLevel: "Knee to waist",
  extraHelp: ["Child"],
  location: {
    address: "TEST ONLY 12 Jalan Example, Selangor",
    confirmed: true,
    point: { lat: 3.06, lng: 101.6 },
  },
  contact: { fullName: "TEST ONLY Citizen", phone: "TEST ONLY phone" },
};
const assessment = {
  ...fixture.assessment,
  reported_facts: [
    {
      field: "people",
      value: "5",
      evidence_ids: ["report:description"],
      excerpts: ["five people"],
    },
    {
      field: "water_level",
      value: "Knee-deep",
      evidence_ids: ["report:description"],
      excerpts: ["knee"],
    },
    {
      field: "emergency",
      value: "Medical help",
      evidence_ids: ["report:description"],
      excerpts: ["help"],
    },
    {
      field: "extra_help",
      value: "Older adult",
      evidence_ids: ["report:description"],
      excerpts: ["adult"],
    },
    {
      field: "location_clue",
      value: "AI landmark",
      evidence_ids: ["report:description"],
      excerpts: ["shop"],
    },
  ],
};
// Handles value for this feature.
const value = (label: string) =>
  within(screen.getByText(label).parentElement!).getByRole("definition");

it("keeps the original form values when extracted message facts differ", () => {
  render(<CaseDetails report={report} assessment={assessment} />);
  expect(value("People needing help")).toHaveTextContent(/^3$/);
  expect(value("Water depth")).toHaveTextContent(/^Knee to waist$/);
  expect(value("Emergency")).toHaveTextContent(/^Evacuation$/);
  expect(value("Extra help")).toHaveTextContent(/^Child$/);
});

it("shows the saved address rather than coordinates or the AI landmark", () => {
  render(<CaseDetails report={report} assessment={assessment} />);
  expect(value("Location")).toHaveTextContent(
    /^TEST ONLY 12 Jalan Example, Selangor$/,
  );
  expect(screen.queryByText(/Latitude:|Longitude:|AI landmark/)).toBeNull();
});

it("does not invent an address from a pin or message clue", () => {
  render(
    <CaseDetails
      report={{ ...report, location: { ...report.location!, address: "" } }}
      assessment={assessment}
    />,
  );
  expect(value("Location")).toHaveTextContent(/^Not provided$/);
  expect(screen.queryByText(/AI landmark|Latitude:|Longitude:/)).toBeNull();
});

it("preserves Not sure and exposes absent form fields truthfully", () => {
  render(
    <CaseDetails
      report={{
        ...report,
        people: "",
        emergency: "",
        waterLevel: "Not sure",
        extraHelp: [],
      }}
      assessment={assessment}
    />,
  );
  expect(value("People needing help")).toHaveTextContent(/^Not provided$/);
  expect(value("Emergency")).toHaveTextContent(/^Not provided$/);
  expect(value("Water depth")).toHaveTextContent(/^Not sure$/);
  expect(value("Extra help")).toHaveTextContent(/^Not provided$/);
});

it("shows the submitted contact with a Call control that cannot initiate a call", async () => {
  render(<CaseDetails report={report} />);
  const contact = value("Contact");
  expect(contact).toHaveTextContent("TEST ONLY Citizen");
  expect(contact).toHaveTextContent("TEST ONLY phone");
  const call = within(contact).getByRole("button", { name: /Call/ });
  expect(call).toBeDisabled();
  expect(call).toHaveAccessibleDescription("Calling is not connected");
  const before = window.location.href;
  await userEvent.click(call);
  expect(window.location.href).toBe(before);
  expect(document.querySelector('a[href^="tel:"]')).toBeNull();
});
