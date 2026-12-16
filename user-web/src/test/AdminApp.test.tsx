// Tests for Admin App.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import AdminApp from "../../../admin-web/src/app/AdminApp";

const mocks = vi.hoisted(() => ({
  user: null as { uid: string; emailVerified: boolean } | null,
  rpc: vi.fn(),
  signIn: vi.fn(),
  observe: vi.fn(),
}));

vi.mock("../lib/googleAuth", () => ({
  observeIdentity: mocks.observe,
  emailSignIn: mocks.signIn,
  googleSignIn: vi.fn(),
  firebaseSignOut: vi.fn(),
  authErrorMessage: () => "Sign-in failed",
}));
vi.mock("../lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock("../../../admin-web/src/pages/LiveSos", () => ({
  LiveSos: () => <h1>SOS Approval Queue</h1>,
}));

vi.mock("../../../admin-web/src/pages/LiveVolunteers", () => ({
  LiveVolunteers: () => <h1>Volunteer Approvals</h1>,
}));

beforeEach(() => {
  mocks.user = null;
  mocks.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  mocks.observe.mockImplementation((next) => {
    next(mocks.user);
    mocks.signIn.mockImplementation(async () =>
      next({ uid: "reviewer", emailVerified: true }),
    );
    return () => {};
  });
});

it("uses one sign-in and preserves the requested review page", async () => {
  render(
    <MemoryRouter initialEntries={["/sos"]}>
      <AdminApp />
    </MemoryRouter>,
  );
  await userEvent.type(
    await screen.findByLabelText("Email"),
    "reviewer@example.test",
  );
  await userEvent.type(screen.getByLabelText("Password"), "test-password");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByRole("navigation", { name: "Admin navigation" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "SOS Approval Queue" }),
  ).toBeInTheDocument();
});

it("keeps ordinary Firebase accounts outside the Admin workspace", async () => {
  mocks.user = { uid: "citizen", emailVerified: true };
  mocks.rpc.mockResolvedValue({ data: false, error: null });
  render(
    <MemoryRouter initialEntries={["/operations"]}>
      <AdminApp />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("This account does not have Admin access."),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("navigation", { name: "Admin navigation" }),
  ).not.toBeInTheDocument();
});

it("opens Volunteer Approvals when the account only has Volunteer review access", async () => {
  mocks.user = { uid: "volunteer-reviewer", emailVerified: true };
  mocks.rpc.mockImplementation(async (name) => ({
    data: name === "can_review_volunteer_applications",
    error: null,
  }));
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <AdminApp />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "Volunteer Approvals" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "SOS Queue" }),
  ).not.toBeInTheDocument();
});
