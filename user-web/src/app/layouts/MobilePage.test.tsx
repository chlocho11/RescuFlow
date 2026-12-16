// Tests for Mobile Page.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { MobilePage } from "./MobilePage";
it("returns shared pages to the known originating page instead of always Home", () => {
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: "/contacts",
          state: { returnTo: "/preparedness", returnLabel: "Preparedness" },
        },
      ]}
    >
      <MobilePage title="Contacts">
        <p>Contacts</p>
      </MobilePage>
    </MemoryRouter>,
  );
  expect(
    screen.getByRole("link", { name: "Back to Preparedness" }),
  ).toHaveAttribute("href", "/preparedness");
});

it("does not send a restricted Volunteer back into another guarded screen", async () => {
  const { Restricted } = await import("./UserShell");
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: "/volunteer/application-status",
          state: { returnTo: "/volunteer/more", returnLabel: "More" },
        },
      ]}
    >
      <Restricted>
        <p>Not connected</p>
      </Restricted>
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(
    screen.getByRole("link", { name: "Review application details" }),
  ).toHaveAttribute("href", "/volunteer/account");
});

it("returns Admin chat to its originating SOS review", async () => {
  const { Heading } = await import("../../components/ui");
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: "/chat/R-1",
          state: { returnTo: "/sos/R-1", returnLabel: "SOS review" },
        },
      ]}
    >
      <Heading title="Mission chat" back="/missions/R-1" />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute(
    "href",
    "/sos/R-1",
  );
});
