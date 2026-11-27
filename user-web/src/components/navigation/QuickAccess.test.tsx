import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { QuickAccess } from "./QuickAccess";

const actions = [
  { id: "sos", label: "SOS", content: <button>SOS</button> },
  { id: "map", label: "Map", content: <button>Map</button> },
];

afterEach(() => localStorage.clear());

it("reorders shortcuts on Save and restores the saved order only for the same profile", async () => {
  const user = userEvent.setup();
  const view = render(<QuickAccess scope="citizen:a" actions={actions} />);
  const shortcutNames = () => within(screen.getByRole("navigation")).getAllByRole("button").map(button => button.textContent);
  await user.click(screen.getByRole("button", { name: "Edit Quick access order" }));
  await user.click(screen.getByRole("button", { name: "Move Map up" }));
  expect(shortcutNames()).toEqual(["SOS", "Map"]);
  await user.click(screen.getByRole("button", { name: "Save order" }));
  expect(shortcutNames()).toEqual(["Map", "SOS"]);
  view.rerender(<QuickAccess scope="citizen:b" actions={actions} />);
  expect(shortcutNames()).toEqual(["SOS", "Map"]);
  view.rerender(<QuickAccess scope="citizen:a" actions={actions} />);
  expect(shortcutNames()).toEqual(["Map", "SOS"]);
});
