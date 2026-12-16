// Tests for About.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { About } from "./About";

it.each(["/about", "/volunteer/about"])(
  "describes connected features and actual limits on %s",
  (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <About />
      </MemoryRouter>,
    );
    expect(
      screen.getByText(/Firebase Authentication and Supabase/),
    ).toBeVisible();
    expect(
      screen.getByText(/AI-assisted analysis is not connected/),
    ).toBeVisible();
    expect(
      screen.getByText(/manual updates.*source timestamps/i),
    ).toBeVisible();
    expect(screen.queryByText(/All flood values.*synthetic/)).toBeNull();
    expect(screen.queryByText(/AI assists interpretation/)).toBeNull();
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute(
      "href",
      path.startsWith("/volunteer") ? "/volunteer/home" : "/",
    );
  },
);
