// Tests for Quick Access.
import { fireEvent, render, screen, within } from "@testing-library/react";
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
  // Handles shortcut Names for this feature.
  const shortcutNames = () =>
    within(screen.getByRole("navigation"))
      .getAllByRole("button")
      .map((button) => button.textContent);
  await user.click(
    screen.getByRole("button", { name: "Edit Quick access order" }),
  );
  const handle = screen.getByRole("button", { name: "Reorder Map" });
  handle.focus();
  await user.keyboard("{ArrowUp}");
  expect(shortcutNames()).toEqual(["SOS", "Map"]);
  await user.click(screen.getByRole("button", { name: "Save order" }));
  expect(shortcutNames()).toEqual(["Map", "SOS"]);
  view.rerender(<QuickAccess scope="citizen:b" actions={actions} />);
  expect(shortcutNames()).toEqual(["SOS", "Map"]);
  view.rerender(<QuickAccess scope="citizen:a" actions={actions} />);
  expect(shortcutNames()).toEqual(["Map", "SOS"]);
});

it("moves a shortcut when its grip is dragged past the next row", async () => {
  const user = userEvent.setup();
  render(<QuickAccess scope="guest" actions={actions} />);
  await user.click(
    screen.getByRole("button", { name: "Edit Quick access order" }),
  );
  const list = screen.getByRole("list", { name: "Shortcut order" });
  const handle = within(list).getByRole("button", { name: "Reorder SOS" });
  for (const row of list.children) {
    Object.defineProperty(row, "offsetTop", {
      get: () => Array.from(list.children).indexOf(row) * 52,
    });
    Object.defineProperty(row, "offsetHeight", { value: 52 });
  }
  // Handles pointer for this feature.
  function pointer(target: Element, type: string, clientY: number) {
    const event = new Event(type, { bubbles: true });
    Object.assign(event, { pointerId: 1, button: 0, clientY });
    fireEvent(target, event);
  }
  pointer(handle, "pointerdown", 22);
  pointer(list, "pointermove", 74);
  pointer(list, "pointerup", 74);
  expect(
    within(list)
      .getAllByRole("listitem")
      .map((row) => row.textContent),
  ).toEqual(["Map", "SOS"]);
  await user.click(screen.getByRole("button", { name: "Save order" }));
  expect(
    within(screen.getByRole("navigation"))
      .getAllByRole("button")
      .map((button) => button.textContent),
  ).toEqual(["Map", "SOS"]);
});
