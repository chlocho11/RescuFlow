import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, it, expect } from "vitest";
import UserApp from "./UserApp";

describe("public first experience", () => {
  it("opens public Home and presents Call as a contact choice", async () => {
    render(
      <MemoryRouter>
        <UserApp />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Your local flood situation" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Call" }));
    expect(
      screen.getByRole("dialog", { name: "Emergency contacts" }),
    ).toBeInTheDocument();
  });
  it("returns a protected request intent through phone verification", async () => {
    render(
      <MemoryRouter initialEntries={["/sos"]}>
        <UserApp />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Continue with your phone" }),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Phone number"), "0100000001");
    await userEvent.click(screen.getByRole("button", { name: "Send code" }));
    await userEvent.type(screen.getByLabelText("Verification code"), "123456");
    await userEvent.click(
      screen.getByRole("button", { name: "Verify phone number" }),
    );
    expect(
      screen.getByRole("heading", { name: "Complete your profile" }),
    ).toBeInTheDocument();
  });
});
