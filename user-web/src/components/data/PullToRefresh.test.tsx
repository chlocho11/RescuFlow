// Tests for Pull To Refresh.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PullToRefresh } from "./PullToRefresh";

it("refreshes only after a deliberate downward pull from the top and prevents duplicate requests", async () => {
  let finish!: () => void;
  const refresh = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <PullToRefresh onRefresh={refresh}>
      <p>Readings</p>
    </PullToRefresh>,
  );
  const content = screen.getByText("Readings");
  fireEvent.touchStart(content, { touches: [{ clientY: 10, clientX: 100 }] });
  fireEvent.touchMove(content, { touches: [{ clientY: 180, clientX: 100 }] });
  fireEvent.touchEnd(content, { touches: [] });
  expect(refresh).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Refresh readings" }));
  expect(refresh).toHaveBeenCalledTimes(1);
  finish();
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Refresh readings" }),
    ).not.toBeDisabled(),
  );
});

it("ignores horizontal pulls, cancelled pulls and pulls started below the top", () => {
  const refresh = vi.fn(async () => {});
  render(
    <PullToRefresh onRefresh={refresh}>
      <p>Readings</p>
    </PullToRefresh>,
  );
  const content = screen.getByText("Readings");
  fireEvent.touchStart(content, { touches: [{ clientY: 10, clientX: 100 }] });
  fireEvent.touchMove(content, { touches: [{ clientY: 50, clientX: 300 }] });
  fireEvent.touchEnd(content);
  fireEvent.touchStart(content, { touches: [{ clientY: 10, clientX: 100 }] });
  fireEvent.touchMove(content, { touches: [{ clientY: 200, clientX: 100 }] });
  fireEvent.touchCancel(content);
  vi.stubGlobal("scrollY", 100);
  fireEvent.touchStart(content, { touches: [{ clientY: 10, clientX: 100 }] });
  fireEvent.touchMove(content, { touches: [{ clientY: 200, clientX: 100 }] });
  fireEvent.touchEnd(content);
  expect(refresh).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

it("keeps outcome wording screen-reader-only and collapses the loader after failure", async () => {
  render(
    <PullToRefresh
      onRefresh={async () => {
        throw new Error("offline");
      }}
    >
      <p>Readings</p>
    </PullToRefresh>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Refresh readings" }));
  expect(await screen.findByText("Couldn’t refresh. Try again.")).toHaveClass(
    "pull-refresh-announcement",
  );
  expect(
    screen.getByRole("button", { name: "Refresh readings" }),
  ).not.toBeDisabled();
  expect(document.querySelector(".pull-refresh-feedback")).toHaveAttribute(
    "data-open",
    "false",
  );
});

it("does not refresh from a header SVG while the main area is scrolled", () => {
  const refresh = vi.fn(async () => {});
  render(
    <div className="rf-home-screen">
      <header>
        <svg data-testid="header-icon">
          <path />
        </svg>
      </header>
      <main id="rf-main">
        <PullToRefresh onRefresh={refresh}>
          <p>Readings</p>
        </PullToRefresh>
      </main>
    </div>,
  );
  document.getElementById("rf-main")!.scrollTop = 150;
  const icon = screen.getByTestId("header-icon");
  fireEvent.touchStart(icon, { touches: [{ clientY: 10, clientX: 100 }] });
  fireEvent.touchMove(icon, { touches: [{ clientY: 200, clientX: 100 }] });
  fireEvent.touchEnd(icon);
  expect(refresh).not.toHaveBeenCalled();
});

it("disables both the icon and touch gesture when snapshot refresh is unavailable", () => {
  const refresh = vi.fn(async () => {});
  render(
    <PullToRefresh enabled={false} onRefresh={refresh}>
      <p>Readings</p>
    </PullToRefresh>,
  );
  expect(
    screen.getByRole("button", { name: "Refresh unavailable" }),
  ).toBeDisabled();
  const content = screen.getByText("Readings");
  fireEvent.touchStart(content, { touches: [{ clientY: 10, clientX: 100 }] });
  fireEvent.touchMove(content, { touches: [{ clientY: 180, clientX: 100 }] });
  fireEvent.touchEnd(content);
  expect(refresh).not.toHaveBeenCalled();
  expect(screen.queryByText("Pull to refresh")).not.toBeInTheDocument();
});
