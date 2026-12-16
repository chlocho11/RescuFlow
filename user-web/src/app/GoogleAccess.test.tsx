// Tests for Google Access.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import UserApp from "./UserApp";
import * as registration from "../pages/auth/onboardingService";

const firebase = vi.hoisted(() => ({
  observer: null as null | ((user: unknown) => void),
  restored: null as unknown,
  observeIdentity: vi.fn(),
  googleSignIn: vi.fn(),
  firebaseSignOut: vi.fn(),
}));
vi.mock("../lib/googleAuth", async () => ({
  ...(await vi.importActual("../lib/googleAuth")),
  ...firebase,
}));
const identity = {
  uid: "real-uid",
  displayName: "Test Citizen",
  email: "person@example.test",
};
// Handles open for this feature.
function open(path = "/") {
  render(
    <MemoryRouter initialEntries={[path]}>
      <UserApp />
    </MemoryRouter>,
  );
}
describe("Firebase Google access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firebase.restored = null;
    firebase.observeIdentity.mockImplementation((callback) => {
      firebase.observer = callback;
      callback(firebase.restored);
      return () => {
        firebase.observer = null;
      };
    });
    firebase.googleSignIn.mockImplementation(async () =>
      firebase.observer?.(identity),
    );
    firebase.firebaseSignOut.mockImplementation(async () =>
      firebase.observer?.(null),
    );
  });
  it("keeps public Home accessible without sign-in", async () => {
    open();
    expect(screen.getByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("navigation", { name: "Guest navigation" }),
      ).getAllByRole("link"),
    ).toHaveLength(2);
    expect(screen.getByRole("link", { name: "SOS" })).toHaveAttribute(
      "href",
      "/sos",
    );
    expect(
      screen.getByRole("navigation", { name: "Quick actions" }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("link", { name: "Call 999" })).toHaveAttribute(
      "href",
      "tel:999",
    );
    expect(
      screen.queryByRole("link", { name: "Emergency Contacts" }),
    ).not.toBeInTheDocument();
  }, 15000);
  it("uses Google sign-in and displays the authenticated account", async () => {
    open("/login");
    expect(
      screen.queryByLabelText("Verification code"),
    ).not.toBeInTheDocument();
    await userEvent.click(
      await screen.findByRole("button", { name: "Continue with Google" }),
    );
    expect(await screen.findByText("person@example.test")).toBeInTheDocument();
    expect(firebase.googleSignIn).toHaveBeenCalledOnce();
    await userEvent.click(
      screen.getAllByRole("button", { name: "Sign out" })[0],
    );
    expect(
      await screen.findByRole("heading", { name: "Choose your role" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      await screen.findByRole("button", { name: "Continue with Google" }),
    ).toBeInTheDocument();
    expect(firebase.firebaseSignOut).toHaveBeenCalledOnce();
  });
  it("keeps Request rescue as an authenticated intent from public Home", async () => {
    open();
    await userEvent.click(screen.getByRole("link", { name: "SOS" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(
      within(screen.getByRole("dialog")).getByRole("link", { name: "Sign in" }),
    ).toHaveAttribute("href", expect.stringContaining("returnTo=%2Fsos"));
    expect(firebase.googleSignIn).not.toHaveBeenCalled();
  });
  it("shows a recoverable popup error without creating a session", async () => {
    firebase.googleSignIn.mockRejectedValue({ code: "auth/popup-blocked" });
    open("/login");
    await userEvent.click(
      await screen.findByRole("button", { name: "Continue with Google" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("popup");
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeEnabled();
  });
  it("restores Firebase identity without another popup", async () => {
    firebase.restored = identity;
    open("/account");
    expect(await screen.findByText("person@example.test")).toBeInTheDocument();
    expect(firebase.googleSignIn).not.toHaveBeenCalled();
  });
  it("does not grant Volunteer operations to a Google-authenticated user", async () => {
    firebase.restored = identity;
    const access = vi
      .spyOn(registration, "hasVolunteerWorkspaceAccess")
      .mockResolvedValue(false);
    const load = vi
      .spyOn(registration.onboardingService, "load")
      .mockResolvedValue({
        fullName: "Test Volunteer",
        phone: "+60000000000",
        icNumber: "TEST",
        status: "pending",
      });
    try {
      open("/volunteer/missions");
      expect(
        await screen.findByText("Awaiting Admin review"),
      ).toBeInTheDocument();
      expect(screen.queryByText("Accept mission")).not.toBeInTheDocument();
    } finally {
      access.mockRestore();
      load.mockRestore();
    }
  });
  it("does not present scenario profiles as the signed-in person's records", async () => {
    firebase.restored = identity;
    open("/profile");
    expect(await screen.findByLabelText("IC number")).toHaveValue("");
    expect(screen.getByLabelText("Contact phone number")).toHaveValue("");
    expect(
      screen.queryByLabelText("Authenticated phone"),
    ).not.toBeInTheDocument();
  });
});
