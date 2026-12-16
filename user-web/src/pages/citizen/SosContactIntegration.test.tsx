// Tests for Sos Contact Integration.
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import { SosForm } from "./SosForm";
const state = vi.hoisted(() => ({
  uid: "owner",
  auth: { currentUser: { uid: "owner", emailVerified: true } },
  single: vi.fn(),
}));
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: state.uid } }),
}));
vi.mock("../../lib/firebase", () => ({ auth: state.auth }));
vi.mock("../../lib/firebaseAccess", () => ({
  firebaseAccessToken: async () => "token",
}));
vi.mock("../../lib/supabase", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({ abortSignal: () => ({ maybeSingle: state.single }) }),
      }),
    }),
  },
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Map SDK boundary</div>,
}));
// Handles saved for this feature.
const saved = (uid = "owner") => ({
  data: {
    uid,
    profileUid: uid,
    schemaVersion: 1,
    fullName: "Saved citizen",
    phone: "+60123456789",
  },
  error: null,
});
// Handles form for this feature.
const form = () => (
  <MemoryRouter>
    <SosForm />
  </MemoryRouter>
);
beforeEach(() => {
  state.uid = "owner";
  state.auth.currentUser = { uid: "owner", emailVerified: true };
  state.single.mockReset().mockResolvedValue(saved());
});
// Handles edit Contact for this feature.
async function editContact() {
  await userEvent.click(screen.getByRole("button", { name: "Edit contact" }));
  await userEvent.clear(screen.getByRole("textbox", { name: "Full name" }));
  await userEvent.type(
    screen.getByRole("textbox", { name: "Full name" }),
    "Request contact",
  );
  await userEvent.clear(
    screen.getByRole("textbox", { name: "Contact phone number" }),
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "Contact phone number" }),
    "+60111111111",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Use contact details" }),
  );
}
it("prefills saved citizen contact in the normal SOS form, with request-only editing and next-request defaults", async () => {
  const view = render(form());
  expect(await screen.findByText("Saved citizen")).toBeInTheDocument();
  expect(screen.getByText("+60123456789")).toBeInTheDocument();
  expect(
    screen.queryByRole("textbox", { name: "Full name" }),
  ).not.toBeInTheDocument();
  await editContact();
  expect(screen.getByText("Request contact")).toBeInTheDocument();
  view.unmount();
  render(form());
  expect(await screen.findByText("Saved citizen")).toBeInTheDocument();
  expect(screen.queryByText("Request contact")).not.toBeInTheDocument();
});
it("preserves an explicit request override when profile loading finishes later", async () => {
  let finish!: (value: ReturnType<typeof saved>) => void;
  state.single.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  render(form());
  await editContact();
  await act(async () => finish(saved()));
  expect(screen.getByText("Request contact")).toBeInTheDocument();
  expect(screen.queryByText("Saved citizen")).not.toBeInTheDocument();
});
it("clears the request draft on UID changes and ignores the old pending profile", async () => {
  let finish!: (value: ReturnType<typeof saved>) => void;
  state.single.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const view = render(form());
  await editContact();
  state.uid = "other";
  state.auth.currentUser = { uid: "other", emailVerified: true };
  state.single.mockResolvedValue({
    data: { ...saved("other").data, fullName: "Other citizen" },
    error: null,
  });
  view.rerender(form());
  expect(await screen.findByText("Other citizen")).toBeInTheDocument();
  await act(async () => finish(saved()));
  await waitFor(() =>
    expect(screen.queryByText("Request contact")).not.toBeInTheDocument(),
  );
  expect(screen.queryByText("Saved citizen")).not.toBeInTheDocument();
});
it("shows loading then a missing saved-contact fallback while Edit remains available", async () => {
  let finish!: (value: { data: null; error: null }) => void;
  state.single.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  render(form());
  expect(screen.getByRole("status")).toHaveTextContent("Loading saved contact");
  expect(screen.getByRole("button", { name: "Edit contact" })).toBeEnabled();
  await act(async () => finish({ data: null, error: null }));
  expect(screen.getByRole("status")).toHaveTextContent(
    "No saved contact details",
  );
  await editContact();
  expect(
    screen.queryByText(/No saved contact details/),
  ).not.toBeInTheDocument();
});
it("shows failed profile loading and lets the citizen enter request contact", async () => {
  state.single.mockRejectedValue(new Error("network failure"));
  render(form());
  expect(
    await screen.findByText(/Saved contact could not be loaded/),
  ).toBeInTheDocument();
  await editContact();
  expect(screen.getByText("Request contact")).toBeInTheDocument();
  expect(
    screen.queryByText(/Saved contact could not be loaded/),
  ).not.toBeInTheDocument();
});
it("does not show late profile failure after explicit request contact is entered", async () => {
  let fail!: (error: Error) => void;
  state.single.mockReturnValue(
    new Promise((_, reject) => {
      fail = reject;
    }),
  );
  render(form());
  await editContact();
  await act(async () => fail(new Error("network failure")));
  expect(screen.getByText("Request contact")).toBeInTheDocument();
  expect(
    screen.queryByText(/Saved contact could not be loaded/),
  ).not.toBeInTheDocument();
});
