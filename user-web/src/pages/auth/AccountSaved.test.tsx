// Tests for Account Saved.
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import { Account } from "./Account";
import type { OnboardingService } from "./onboardingService";
const identity = vi.hoisted(() => ({ uid: "citizen-test" }));
vi.mock("../../app/context", () => ({
  useSession: () => ({
    authReady: true,
    session: {
      uid: identity.uid,
      name: "TEST ONLY Citizen",
      email: "citizen@example.test",
    },
    signOut: vi.fn(),
  }),
}));
beforeEach(() => {
  identity.uid = "citizen-test";
});
// Handles Destination for this feature.
function Destination() {
  const location = useLocation();
  return (
    <output>
      {location.pathname}
      {location.hash}
    </output>
  );
}
// Handles open for this feature.
function open(source: OnboardingService, returnTo = "/sos") {
  return render(
    <MemoryRouter
      initialEntries={[`/profile?returnTo=${encodeURIComponent(returnTo)}`]}
    >
      <Routes>
        <Route path="/profile" element={<Account profileService={source} />} />
        <Route path="*" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
}
// Handles fill for this feature.
async function fill() {
  await screen.findByLabelText("Contact phone number");
  fireEvent.change(screen.getByLabelText("Contact phone number"), {
    target: { value: "+60000000000" },
  });
  fireEvent.change(screen.getByLabelText("IC number"), {
    target: { value: "TEST ONLY" },
  });
}
it.each(["/sos", "/settings#town-preferences"])(
  "returns to %s only after server acknowledgement",
  async (returnTo) => {
    let finish!: () => void;
    const source = {
      load: async () => null,
      submit: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            finish = resolve;
          }),
      ),
    };
    open(source, returnTo);
    await fill();
    await userEvent.click(
      screen.getByRole("button", { name: "Save and continue" }),
    );
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    expect(screen.queryByRole("heading", { name: "Profile saved" })).toBeNull();
    await act(async () => finish());
    expect(await screen.findByText(returnTo)).toBeVisible();
    expect(source.submit).toHaveBeenCalledOnce();
  },
);
it("keeps the form and retry on failed saves instead of a success state", async () => {
  open({
    load: async () => null,
    submit: async () => {
      throw Error("Could not save test profile");
    },
  });
  await fill();
  await userEvent.click(
    screen.getByRole("button", { name: "Save and continue" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not save");
  expect(screen.queryByRole("heading", { name: "Profile saved" })).toBeNull();
  expect(
    screen.getByRole("button", { name: "Save and continue" }),
  ).toBeEnabled();
});
it("does not confirm another account after a pending save finishes", async () => {
  let finish!: () => void;
  const source = {
    load: async () => null,
    submit: () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  };
  const view = open(source);
  await fill();
  await userEvent.click(
    screen.getByRole("button", { name: "Save and continue" }),
  );
  identity.uid = "other-test";
  view.rerender(
    <MemoryRouter initialEntries={["/profile?returnTo=%2Fsos"]}>
      <Routes>
        <Route path="/profile" element={<Account profileService={source} />} />
        <Route path="/sos" element={<h1>Request rescue</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  await act(async () => finish());
  expect(screen.queryByRole("heading", { name: "Profile saved" })).toBeNull();
});

it("does not label Citizen contact numbers unverified", async () => {
  open({ load: async () => null, submit: async () => {} });
  await fill();
  expect(screen.queryByText(/unverified/i)).toBeNull();
});
