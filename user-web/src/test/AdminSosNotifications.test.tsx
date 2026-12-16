// Tests for Admin Sos Notifications.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { AdminSosNotifications } from "../../../admin-web/src/app/layouts/AdminSosNotifications";

vi.mock("../lib/supabase", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            limit: () => ({
              abortSignal: async () => ({
                data: [
                  {
                    reference: "test-report",
                    received_at: "2026-12-01T00:00:00Z",
                    report_title: "Evacuation help",
                    priority_level: "high",
                  },
                ],
                error: null,
              }),
            }),
          }),
        }),
      }),
    }),
  },
}));

it("opens the matching SOS and keeps its opened state scoped to the Admin account", async () => {
  // Handles app for this feature.
  const app = (uid: string, pathname = "/operations") => (
    <MemoryRouter>
      <AdminSosNotifications key={uid} uid={uid} pathname={pathname} />
    </MemoryRouter>
  );
  const view = render(app("test-admin-a"));
  try {
    fireEvent.click(screen.getByText("SOS notifications"));
    const report = await screen.findByRole("link", { name: /Evacuation help/ });
    expect(within(report).getByText("Evacuation help")).toHaveAttribute(
      "title",
      "Evacuation help",
    );
    expect(within(report).getByText("High")).toHaveAttribute(
      "data-level",
      "high",
    );
    expect(within(report).getByText("New")).toBeVisible();
    expect(report).toHaveAttribute("href", "/sos/test-report");
    fireEvent.click(report);
    expect(report.closest("details")).not.toHaveAttribute("open");
    fireEvent.click(screen.getByText("SOS notifications"));
    expect(within(report).getByText("Opened")).toBeVisible();
    view.rerender(app("test-admin-a", "/sos/test-report"));
    expect(report).toHaveAttribute("aria-current", "page");
    view.rerender(app("test-admin-b"));
    fireEvent.click(screen.getByText("SOS notifications"));
    expect(
      within(
        await screen.findByRole("link", { name: /Evacuation help/ }),
      ).getByText("New"),
    ).toBeVisible();
  } finally {
    localStorage.removeItem("rescuflow:admin-opened-sos:test-admin-a");
  }
});
