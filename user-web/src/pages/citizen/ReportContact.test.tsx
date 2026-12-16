// Tests for Report Contact.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it } from "vitest";
import { ReportContact } from "./ReportContact";
it("shows the current profile values and lets the citizen edit this request's contact", async () => {
  // Handles Example for this feature.
  function Example() {
    const [contact, setContact] = useState({
      fullName: "Example Citizen",
      phone: "+60000000000",
    });
    return <ReportContact value={contact} onChange={setContact} />;
  }
  render(<Example />);
  expect(screen.getByText("Example Citizen")).toBeInTheDocument();
  expect(screen.getByText("+60000000000")).toBeInTheDocument();
  expect(screen.queryByText(/unverified/i)).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Edit contact" }));
  const editor = screen.getByRole("dialog", { name: "Edit contact" });
  expect(within(editor).queryByText(/verified phone number/i)).toBeNull();
  await userEvent.clear(within(editor).getByLabelText("Contact phone number"));
  await userEvent.type(
    within(editor).getByLabelText("Contact phone number"),
    "+60000000001",
  );
  await userEvent.click(
    within(editor).getByRole("button", { name: "Use contact details" }),
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("+60000000001")).toBeInTheDocument();
});
it("does not invent a profile when contact data is unavailable", () => {
  render(<ReportContact />);
  expect(
    screen.getByText("Contact details are not available yet."),
  ).toBeInTheDocument();
  expect(screen.queryByText("Example Citizen")).not.toBeInTheDocument();
});
