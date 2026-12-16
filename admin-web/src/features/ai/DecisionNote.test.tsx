// Tests for Decision Note.
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { DecisionNote, citizenNoteSuggestion } from "./DecisionNote";
// Handles Form for this feature.
function Form({
  initial = "",
  disabled = false,
}: {
  initial?: string;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <DecisionNote value={value} onChange={setValue} disabled={disabled} />
      <button>Next control</button>
    </>
  );
}
it("inserts a suggested Citizen message on Tab without submitting or changing the decision", async () => {
  const user = userEvent.setup();
  render(<Form />);
  const input = screen.getByRole("textbox", { name: "Decision note" });
  expect(input).toHaveValue("");
  expect(input).toHaveAttribute("placeholder", citizenNoteSuggestion);
  await user.click(input);
  await user.tab();
  expect(input).toHaveValue(citizenNoteSuggestion);
  expect(input).toHaveFocus();
  await user.tab();
  expect(screen.getByRole("button", { name: "Next control" })).toHaveFocus();
});
it("offers touch insertion and never overwrites an Admin draft", async () => {
  const user = userEvent.setup();
  const view = render(<Form />);
  await user.click(screen.getByRole("button", { name: "Use suggestion" }));
  expect(screen.getByRole("textbox")).toHaveValue(citizenNoteSuggestion);
  view.unmount();
  render(<Form initial="Actual rejection reason" />);
  await user.click(screen.getByRole("textbox"));
  await user.tab();
  expect(screen.getByRole("textbox")).toHaveValue("Actual rejection reason");
  expect(screen.queryByRole("button", { name: "Use suggestion" })).toBeNull();
});
it("preserves reverse keyboard navigation and disabled submission state", async () => {
  const user = userEvent.setup();
  const view = render(<Form />);
  await user.click(screen.getByRole("textbox"));
  await user.tab({ shift: true });
  expect(screen.getByRole("textbox")).toHaveValue("");
  view.unmount();
  render(<Form disabled />);
  expect(screen.getByRole("textbox")).toBeDisabled();
  expect(screen.getByRole("button", { name: "Use suggestion" })).toBeDisabled();
});
