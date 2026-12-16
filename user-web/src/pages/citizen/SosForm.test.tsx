// Tests for Sos Form.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { SosForm } from "./SosForm";
import { emptySosInput } from "./sosModel";
const identity = vi.hoisted(() => ({ uid: "test-uid" }));
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: identity.uid } }),
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Confirmed map</div>,
}));
vi.mock("./SosDetails", () => ({
  SosDetails: ({
    onChange,
    onReview,
  }: {
    onChange(value: unknown): void;
    onReview(): void;
  }) => (
    <button
      onClick={() => {
        onChange({
          ...emptySosInput(),
          emergency: "Evacuation help",
          people: 3,
          description: "Need help",
          waterLevel: "Not sure",
          location: {
            point: { lat: 3, lng: 101 },
            confirmed: true,
            address: "Example",
          },
        });
        onReview();
      }}
    >
      Review request
    </button>
  ),
}));
it("keeps unconfirmed submission in Review and reuses the retry key", async () => {
  const submit = vi
    .fn()
    .mockRejectedValue(new Error("Submission not confirmed"));
  render(
    <MemoryRouter>
      <SosForm submissionService={{ submit }} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Review request" }));
  await userEvent.click(screen.getByRole("button", { name: "Submit SOS" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("not confirmed");
  expect(
    screen.queryByText("Your request has been received."),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(submit.mock.calls[0][1].submissionKey).toBe(
    submit.mock.calls[1][1].submissionKey,
  );
});
it("shows a receipt only after service acknowledgement and never passes preview as a UID", async () => {
  const submit = vi.fn().mockResolvedValue({
    reference: "PREVIEW-1",
    receivedAt: "2026-10-26T03:00:00Z",
  });
  render(
    <MemoryRouter>
      <SosForm preview submissionService={{ submit }} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Review request" }));
  await userEvent.click(screen.getByRole("button", { name: "Submit SOS" }));
  expect(
    await screen.findByText("Your request has been received."),
  ).toBeInTheDocument();
  expect(submit.mock.calls[0][1].actorUid).toBeUndefined();
  expect(screen.getByRole("link", { name: "Track request" })).toHaveAttribute(
    "href",
    "/dev/preview/track",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "View submitted details" }),
  );
  expect(
    screen.queryByRole("button", { name: "Submit SOS" }),
  ).not.toBeInTheDocument();
});

it("clears the original SOS draft when the authenticated UID changes", async () => {
  const view = render(
    <MemoryRouter>
      <SosForm />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Review request" }));
  expect(
    screen.getByRole("heading", { name: "Review request" }),
  ).toBeInTheDocument();
  identity.uid = "different-user";
  view.rerender(
    <MemoryRouter>
      <SosForm />
    </MemoryRouter>,
  );
  expect(
    screen.getByRole("heading", { name: "Request rescue" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("Need help")).not.toBeInTheDocument();
  identity.uid = "test-uid";
});

it("does not change an acknowledged submission when a late profile read finishes", async () => {
  let finish: (value: { fullName: string; phone: string }) => void = () => {};
  const contactSource = {
    read: () =>
      new Promise<{ fullName: string; phone: string }>((resolve) => {
        finish = resolve;
      }),
  };
  const submit = vi.fn().mockResolvedValue({
    reference: "PREVIEW-ACK",
    receivedAt: "2026-10-26T03:00:00Z",
  });
  render(
    <MemoryRouter>
      <SosForm contactSource={contactSource} submissionService={{ submit }} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Review request" }));
  await userEvent.click(screen.getByRole("button", { name: "Submit SOS" }));
  expect(
    await screen.findByText("Your request has been received."),
  ).toBeInTheDocument();
  await act(async () =>
    finish({ fullName: "Late profile contact", phone: "+60000000000" }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "View submitted details" }),
  );
  expect(screen.queryByText("Late profile contact")).not.toBeInTheDocument();
});
