import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { OperationsCasePreview } from "../../pages/OperationsCasePreview";

vi.mock("react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & {
    to: string;
    children: ReactNode;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("lucide-react", () => ({
  X: () => <span aria-hidden="true">x</span>,
}));

afterEach(cleanup);

function renderPreview(status: string, onFollow = vi.fn()) {
  return {
    onFollow,
    ...render(
      <OperationsCasePreview
        reference="case-1"
        emergency="Flooded home"
        status={status}
        statusLabel={status === "approved" ? "Awaiting Volunteer" : "En route"}
        priority="high"
        address="Klang"
        people={2}
        volunteerName="Volunteer Test"
        locations={[
          {
            reference: "case-1",
            participant: "volunteer",
            latitude: 3.1,
            longitude: 101.5,
            accuracy: 10,
            observed_at: "2026-12-21T09:00:00Z",
          },
        ]}
        feedUnavailable={false}
        isStale={() => false}
        onClose={vi.fn()}
        onFollow={onFollow}
      />,
    ),
  };
}

it("routes approved rescues back to their SOS record", () => {
  renderPreview("approved");

  expect(
    screen.getByRole("link", { name: "Open SOS record" }),
  ).toHaveAttribute("href", "/sos/case-1");
  expect(screen.getByText("Awaiting acceptance")).toBeVisible();
});

it("opens the mission workspace and preserves map follow control", async () => {
  const user = userEvent.setup();
  const { onFollow } = renderPreview("en_route");

  expect(screen.getByRole("link", { name: "Open mission" })).toHaveAttribute(
    "href",
    "/missions/case-1",
  );
  await user.click(screen.getByRole("button", { name: "Follow" }));
  expect(onFollow).toHaveBeenCalledWith("volunteer");
});
