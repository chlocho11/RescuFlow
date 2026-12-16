// Tests for Sos Details.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { SosDetails } from "./SosDetails";
import type { SosInput } from "./sosModel";
import { emptySosInput } from "./sosModel";
vi.mock("./SosLocation", () => ({
  SosLocation: () => <div>Location picker</div>,
}));
it("validates citizen facts before handing them to review", async () => {
  const review = vi.fn();
  // Handles Example for this feature.
  function Example() {
    const [value, onChange] = useState(emptySosInput());
    return <SosDetails value={value} onChange={onChange} onReview={review} />;
  }
  render(<Example />);
  await userEvent.click(screen.getByRole("button", { name: "Review request" }));
  expect(screen.getByRole("alert")).toHaveTextContent("confirm where help");
  expect(review).not.toHaveBeenCalled();
});
it("retains reported urgency separately and passes actual selected files to review", async () => {
  const review = vi.fn();
  function Example() {
    const [value, onChange] = useState<SosInput>({
      ...emptySosInput(),
      location: {
        point: { lat: 3, lng: 101 },
        address: "Example",
        confirmed: true,
      },
    });
    return <SosDetails value={value} onChange={onChange} onReview={review} />;
  }
  render(<Example />);
  await userEvent.click(screen.getByLabelText("Trapped by floodwater"));
  await userEvent.click(screen.getByLabelText("Not sure"));
  await userEvent.click(screen.getByLabelText("High"));
  await userEvent.type(screen.getByLabelText("People needing help"), "3");
  await userEvent.type(
    screen.getByLabelText("Describe the situation"),
    "Water rising; need help leaving.",
  );
  const file = new File(["picture"], "example.png", { type: "image/png" });
  const picker = screen.getByLabelText("Photos (optional)");
  expect(picker).toHaveAccessibleDescription(/1 MB or smaller/);
  const oversized = new File([new Uint8Array(1048577)], "too-large.png", {
    type: "image/png",
  });
  await userEvent.upload(picker, [oversized, file]);
  expect(screen.getByRole("alert")).toHaveTextContent(
    "This photo is over 1 MB. Choose a smaller photo.",
  );
  expect(screen.getByText("1 photo added.")).toBeVisible();
  expect(screen.queryByText("too-large.png")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Review request" }));
  expect(review).toHaveBeenCalledWith(
    expect.objectContaining({
      people: 3,
      reportedUrgency: "High",
      photos: [file],
    }),
  );
});
