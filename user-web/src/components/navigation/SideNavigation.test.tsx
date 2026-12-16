// Tests for Side Navigation.
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { SideNavigation } from "./SideNavigation";
it("groups guest destinations and closes after navigation", async () => {
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <SideNavigation
        volunteer={false}
        signedIn={false}
        onClose={onClose}
        onSignOut={vi.fn()}
      />
    </MemoryRouter>,
  );
  const drawer = screen.getByRole("dialog", { name: "Menu" });
  expect(drawer).toHaveClass("side-navigation");
  expect(within(drawer).getByRole("link", { name: /Sign in/ })).toHaveAttribute(
    "href",
    "/access",
  );
  expect(
    within(drawer).queryByRole("button", { name: "Sign out" }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    within(drawer).getByRole("link", { name: "Preparedness" }),
  );
  expect(onClose).toHaveBeenCalledOnce();
});
it("preserves Volunteer eligibility destinations without approval badges", () => {
  render(
    <MemoryRouter>
      <SideNavigation
        volunteer
        signedIn
        onClose={vi.fn()}
        onSignOut={vi.fn()}
      />
    </MemoryRouter>,
  );
  expect(
    screen.getByRole("link", { name: "Application & credentials" }),
  ).toHaveAttribute("href", "/volunteer/application-status");
  expect(
    screen.getByRole("link", { name: "Public flood awareness" }),
  ).toHaveAttribute("href", "/");
  expect(screen.queryByText("Verified")).not.toBeInTheDocument();
});
it("handles Escape without leaving a scroll lock", () => {
  const onClose = vi.fn();
  const { unmount } = render(
    <MemoryRouter>
      <SideNavigation
        volunteer={false}
        signedIn={false}
        onClose={onClose}
        onSignOut={vi.fn()}
      />
    </MemoryRouter>,
  );
  fireEvent(
    screen.getByRole("dialog"),
    new Event("cancel", { cancelable: true }),
  );
  expect(onClose).toHaveBeenCalledOnce();
  unmount();
  expect(document.documentElement.style.overflow).not.toBe("hidden");
});
it("keeps the drawer open and reports failed sign-out", async () => {
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <SideNavigation
        volunteer={false}
        signedIn
        onClose={onClose}
        onSignOut={vi.fn().mockRejectedValue(new Error("offline"))}
      />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not sign out",
  );
  expect(onClose).not.toHaveBeenCalled();
});

it("returns focus to the menu opener after unmount", async () => {
  const opener = document.createElement("button");
  document.body.append(opener);
  opener.focus();
  const { unmount } = render(
    <MemoryRouter>
      <SideNavigation
        volunteer={false}
        signedIn={false}
        onClose={vi.fn()}
        onSignOut={vi.fn()}
      />
    </MemoryRouter>,
  );
  screen.getByRole("button", { name: "Close menu" }).focus();
  unmount();
  await waitFor(() => expect(document.activeElement).toBe(opener));
  opener.remove();
});
