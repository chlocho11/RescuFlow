import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { HomeGuide } from "./HomeGuide";
import { MemoryRouter } from "react-router";

it("keeps Home accessible, highlights each guest step and remembers dismissal", async () => {
  localStorage.clear();
  const home = <MemoryRouter><button data-guide="location">Town</button><button data-guide="map">Map</button><HomeGuide role="guest" /></MemoryRouter>;
  const view = render(home);
  expect(screen.getByRole("dialog", {name:"Welcome to RescuFlow"})).toBeVisible();
  await userEvent.click(screen.getByRole("button", {name:"Continue"}));
  await userEvent.click(screen.getByRole("button", {name:"Back"}));
  await userEvent.click(screen.getByRole("button", {name:"Continue"}));
  await userEvent.click(screen.getByRole("button", {name:"Show me around"}));
  const guide = within(screen.getByRole("dialog"));
  expect(guide.getByText("Choose your town")).toBeVisible();
  await userEvent.click(guide.getByRole("button", {name:"Next"}));
  expect(guide.getByText("Explore the flood map")).toBeVisible();
  await userEvent.click(guide.getByRole("button", {name:"Back"}));
  await userEvent.click(guide.getByRole("button", {name:"Skip"}));
  view.unmount();
  render(home);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByText("Explore RescuFlow")).toBeNull();
});
