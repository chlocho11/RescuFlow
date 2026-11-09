import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { expect, it, vi } from "vitest";
import { HomeHeader } from "./HomeHeader";

function CurrentQuery() {
  return <output>{useLocation().search}</output>;
}

it("lists all verified places in A–Z order and updates the selected area from search", async () => {
  const user = userEvent.setup();
  render(<StrictMode><MemoryRouter initialEntries={["/?area=Subang+Jaya&from=map"]}>
    <HomeHeader onMenu={vi.fn()} expanded={false} menuRef={{ current: null }} />
    <CurrentQuery />
  </MemoryRouter></StrictMode>);

  await user.click(screen.getByRole("button", { name: /select location.*Subang Jaya/i }));
  const dialog = screen.getByRole("dialog", { name: "Select location" });
  const list = within(dialog).getByRole("list");
  const places = within(list).getAllByRole("button");
  expect(places).toHaveLength(92);
  const names = places.map(place => place.querySelector("strong")?.textContent);
  expect(names).toEqual([...names].sort((a, b) => a!.localeCompare(b!, "en-MY", { numeric: true })));
  expect(within(list).getByRole("button", { name: /Subang Jaya Petaling/i })).toHaveAttribute("aria-current", "true");

  const search = within(dialog).getByRole("searchbox", { name: "Search locations" });
  expect(search).toHaveFocus();
  await user.type(search, "no such place");
  expect(within(dialog).getByText("No matching locations.")).toBeVisible();
  await user.clear(search);
  await user.type(search, "kubu bharu");
  await user.click(within(dialog).getByRole("button", { name: /Kuala Kubu Baharu Hulu Selangor/i }));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /select location.*Kuala Kubu Baharu/i })).toHaveFocus();
  expect(screen.getByText("?area=Kuala+Kubu+Baharu&from=map")).toBeInTheDocument();
});
