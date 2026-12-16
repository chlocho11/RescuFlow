// Tests for Phone Auth.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PhoneAuthTest } from "./PhoneAuthTest";

const auth = vi.hoisted(() => ({
  requestCode: vi.fn(),
  verifyCode: vi.fn(),
  logout: vi.fn(),
  observe: vi.fn(() => () => {}),
}));
vi.mock("../../lib/emulatorAuth", () => auth);

// Handles show for this feature.

function show() {
  render(
    <MemoryRouter>
      <PhoneAuthTest />
    </MemoryRouter>,
  );
}

describe("local phone authentication", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires an international number before contacting Firebase", async () => {
    show();
    await userEvent.type(screen.getByLabelText("Phone number"), "0123456789");
    await userEvent.click(
      screen.getByRole("button", { name: "Request test code" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("country code");
    expect(auth.requestCode).not.toHaveBeenCalled();
  });

  it("retains the verification step after a wrong code and accepts a retry", async () => {
    auth.requestCode.mockResolvedValue("verification-id");
    auth.verifyCode
      .mockRejectedValueOnce({ code: "auth/invalid-verification-code" })
      .mockResolvedValueOnce(undefined);
    show();
    await userEvent.type(screen.getByLabelText("Phone number"), "+16505553434");
    await userEvent.click(
      screen.getByRole("button", { name: "Request test code" }),
    );
    await userEvent.type(
      await screen.findByLabelText("Verification code"),
      "000000",
    );
    await userEvent.click(screen.getByRole("button", { name: "Verify code" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("incorrect");
    await userEvent.clear(screen.getByLabelText("Verification code"));
    await userEvent.type(screen.getByLabelText("Verification code"), "987654");
    await userEvent.click(screen.getByRole("button", { name: "Verify code" }));
    expect(auth.verifyCode).toHaveBeenLastCalledWith(
      "verification-id",
      "987654",
    );
    expect(screen.queryByText(/Approved Volunteer/)).not.toBeInTheDocument();
  });

  it("explains an unavailable emulator and allows retrying", async () => {
    auth.requestCode.mockRejectedValue({ code: "auth/network-request-failed" });
    show();
    await userEvent.type(screen.getByLabelText("Phone number"), "+16505553434");
    await userEvent.click(
      screen.getByRole("button", { name: "Request test code" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("emulator");
    expect(
      screen.getByRole("button", { name: "Request test code" }),
    ).toBeEnabled();
  });
});
