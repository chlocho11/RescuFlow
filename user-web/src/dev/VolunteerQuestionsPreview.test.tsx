import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { VolunteerQuestionsPreview } from "./VolunteerQuestionsPreview";

it("sends each controlled landmark question and isolates its conversation on scenario changes", async () => {
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={["/dev/preview/volunteer-questions?landmark=one"]}>
    <VolunteerQuestionsPreview />
  </MemoryRouter>);
  for (const [scenario, question] of [
    ["one", "Are you in front of KK Mart on Jalan Contoh A?"],
    ["multiple", "Which street or nearby sign can you see?"],
    ["none", "What shop or sign can you see near you?"],
  ]) {
    await user.selectOptions(screen.getByRole("combobox"), scenario);
    const suggestion = await screen.findByRole("button", { name: question });
    expect(screen.queryByRole("article")).toBeNull();
    await user.click(suggestion);
    expect(await screen.findByRole("article")).toHaveTextContent(question);
    expect(screen.queryByRole("button", { name: question })).toBeNull();
    expect(screen.getByRole("button", { name: "How many people need help right now?" })).toBeEnabled();
  }
});
