// Tests for Town Preferences.
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { TownPreferences } from "./TownPreferences";
import { readFavouriteTowns } from "./favouriteTowns";

it("saves supported favourite towns per account on the device", () => {
  const view = render(<TownPreferences uid="first" />);
  fireEvent.change(screen.getByLabelText("Default forecast town"), {
    target: { value: "Ampang" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add Ampang" }));
  expect(readFavouriteTowns("first")).toEqual(["Ampang"]);
  view.rerender(<TownPreferences uid="second" />);
  expect(screen.queryByRole("button", { name: "Remove Ampang" })).toBeNull();
  view.rerender(<TownPreferences uid="first" />);
  fireEvent.click(screen.getByRole("button", { name: "Remove Ampang" }));
  expect(readFavouriteTowns("first")).toEqual([]);
});
