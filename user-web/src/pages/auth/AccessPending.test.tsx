// Tests for Access Pending.
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { Auth } from "./Auth";
import { Account } from "./Account";
import { VolunteerAccessLoader } from "./VolunteerAccessLoader";
import type { OnboardingService } from "./onboardingService";

const providers = vi.hoisted(() => ({
  session: null as null | { uid: string; email: string; name: string },
  signIn: vi.fn(),
}));
vi.mock("../../app/context", () => ({
  useSession: () => ({ authReady: true, ...providers }),
}));

it("keeps Google sign-in busy until the provider responds and allows retry after failure", async () => {
  providers.session = null;
  let reject!: (error: Error) => void;
  providers.signIn.mockReturnValueOnce(
    new Promise((_, fail) => {
      reject = fail;
    }),
  );
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Auth />
    </MemoryRouter>,
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Continue with Google" }),
  );
  expect(screen.getByRole("button", { name: "Signing in…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled();
  await act(async () => reject(new Error("Provider failed")));
  expect(screen.getByRole("alert")).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Continue with Google" }),
  ).toBeEnabled();
});

it("delays Volunteer artwork until a slow check needs it", () => {
  vi.useFakeTimers();
  try {
    const view = render(<VolunteerAccessLoader />);
    expect(screen.queryByRole("status")).toBeNull();
    act(() => vi.advanceTimersByTime(301));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Checking your Volunteer access…",
    );
    view.unmount();
  } finally {
    vi.useRealTimers();
  }
});

it("keeps the application visible through document completion, saving and an unconfirmed receipt", async () => {
  providers.session = {
    uid: "test-volunteer",
    email: "volunteer@example.test",
    name: "Test Volunteer",
  };
  let progress!: (count: number) => void;
  let reject!: (error: Error) => void;
  const source: OnboardingService = {
    load: async () => null,
    submit: vi.fn((_uid, _role, _input, report) => {
      progress = report!;
      return new Promise<void>((_, fail) => {
        reject = fail;
      });
    }),
  };
  render(
    <MemoryRouter initialEntries={["/volunteer/apply"]}>
      <Account volunteer profileService={source} />
    </MemoryRouter>,
  );
  fireEvent.change(await screen.findByLabelText("Contact phone number"), {
    target: { value: "0123456789" },
  });
  fireEvent.change(screen.getByLabelText("IC number"), {
    target: { value: "TEST ONLY" },
  });
  const example = new File(["test only"], "example.pdf", {
    type: "application/pdf",
  });
  await userEvent.upload(screen.getByLabelText("Identity document"), example);
  await userEvent.upload(
    screen.getByLabelText("Volunteer / rescue certification"),
    example,
  );
  const submit = screen.getByRole("button", {
    name: "Submit application",
  }) as HTMLButtonElement;
  fireEvent.submit(submit.form!);
  expect(
    screen.getByRole("button", { name: "Uploading documents (0 of 2)…" }),
  ).toBeDisabled();
  act(() => progress(1));
  expect(screen.getByRole("status")).toHaveTextContent(
    "1 of 2 documents uploaded",
  );
  act(() => progress(2));
  expect(
    screen.getByRole("button", { name: "Saving your application…" }),
  ).toBeDisabled();
  expect(screen.getByLabelText("Identity document")).toBeVisible();
  await act(async () => reject(new Error("Could not confirm receipt")));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Could not confirm receipt",
  );
  expect(
    screen.getByRole("button", { name: "Submit application" }),
  ).toBeEnabled();
});
