// Tests for Alerts.
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it, vi } from "vitest";
import { Alerts } from "./Alerts";
import { saveForecastArea } from "./selectedForecastArea";
import { Track } from "./Track";
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: null }),
  useScenario: () => ({ notifications: [], requests: [] }),
}));
it("shows one mixed list with distinct types and explicit unread state", async () => {
  const dataSource = {
    load: vi.fn().mockResolvedValue({
      status: "ready",
      records: [
        {
          id: "warning",
          kind: "warning",
          title: "Heavy rain warning",
          detail: "Low-lying areas affected.",
          at: "2026-10-26T02:00:00Z",
          read: false,
        },
        {
          id: "rescue",
          kind: "rescue",
          title: "Volunteer assigned",
          detail: "Your request has an assigned Volunteer.",
          at: "2026-10-26T01:00:00Z",
          read: true,
        },
      ],
    }),
    markRead: vi.fn(),
  };
  render(
    <MemoryRouter>
      <Alerts dataSource={dataSource} />
    </MemoryRouter>,
  );
  const warning = await screen.findByRole("link", {
    name: /Heavy rain warning/,
  });
  expect(warning).toHaveAttribute("href", "/alerts/warning");
  expect(warning).toHaveAttribute("data-unread", "true");
  expect(screen.getByText("Flood & weather")).toBeInTheDocument();
  expect(screen.getByText("Rescue update")).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Flood & Weather" }),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Updates" }));
  expect(screen.queryByText("Heavy rain warning")).toBeNull();
  expect(screen.getByText("Volunteer assigned")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Warnings" }));
  expect(screen.getByText("Heavy rain warning")).toBeVisible();
  expect(screen.queryByText("Volunteer assigned")).toBeNull();
});
it("shows an unavailable state without manufacturing notifications", async () => {
  render(
    <MemoryRouter>
      <Alerts
        dataSource={{
          load: async () => ({ status: "unavailable", records: [] }),
          markRead: vi.fn(),
        }}
      />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("Notifications are unavailable."),
  ).toBeInTheDocument();
  expect(screen.queryByText("Volunteer assigned")).not.toBeInTheDocument();
});

it("groups confirmed changes for one SOS under its latest update", async () => {
  const records = ["First update", "Latest update"].map((title, index) => ({
    id: String(index),
    title,
    kind: "rescue" as const,
    detail: "Status",
    reference: "test-case",
    at: `2026-10-26T0${index}:00:00Z`,
    read: false,
  }));
  render(
    <MemoryRouter initialEntries={["/alerts"]}>
      <Routes>
        <Route
          path="/alerts"
          element={
            <Alerts
              dataSource={{
                load: async () => ({ status: "ready", records }),
                markRead: vi.fn(),
              }}
            />
          }
        />
        <Route
          path="/track"
          element={
            <Track
              preview
              dataSource={{
                load: async () => ({
                  status: "ready",
                  records: [
                    {
                      reference: "test-case",
                      title: "Evacuation help",
                      area: "Klang",
                      submittedAt: "2026-10-26T00:00:00Z",
                      status: "Under review",
                      history: [],
                      original: {
                        people: 1,
                        emergency: "Evacuation",
                        waterLevel: "Not sure",
                        extraHelp: [],
                        description: "Test submission",
                      },
                    },
                  ],
                }),
              }}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: /Latest update/ }),
  ).toBeVisible();
  expect(
    screen.getByText("Earlier updates (1)").closest("details"),
  ).not.toHaveAttribute("open");
  await userEvent.click(screen.getByText("Earlier updates (1)"));
  expect(
    screen.getByText("Earlier updates (1)").closest("details"),
  ).toHaveAttribute("open");
  expect(screen.getByRole("link", { name: /First update/ })).toBeVisible();
  expect(screen.getByRole("link", { name: /First update/ })).toHaveClass(
    "notification-row-earlier",
  );
  expect(screen.getByRole("link", { name: /Latest update/ })).not.toHaveClass(
    "notification-row-earlier",
  );
  await userEvent.click(screen.getByRole("link", { name: /First update/ }));
  const sheet = await screen.findByRole("dialog", { name: "Track" });
  expect(within(sheet).getByText("Evacuation help")).toBeVisible();
  expect(within(sheet).getByText("Status timeline")).toBeVisible();
});

it("uses the Home town for official weather even when an old alert link specifies another town", () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  const view = render(
    <MemoryRouter initialEntries={["/alerts?area=Petaling%20Jaya"]}>
      <Alerts />
    </MemoryRouter>,
  );
  try {
    const weather = within(
      screen.getByRole("region", { name: "Official weather warnings" }),
    );
    expect(weather.getByText("Current location")).toBeVisible();
    expect(weather.getByText("Klang")).toBeVisible();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    act(() => saveForecastArea("Shah Alam"));
    expect(weather.getByText("Shah Alam")).toBeVisible();
  } finally {
    view.unmount();
    localStorage.removeItem("rescuflow:forecast-area");
  }
});

it("keeps preview read receipts separate for different identities", async () => {
  const { createNotificationPreview } =
    await import("../../dev/previewNotifications");
  const source = createNotificationPreview(true);
  const signal = new AbortController().signal;
  await source.markRead("preview-assigned", { actorUid: "first", signal });
  expect(
    (await source.load({ actorUid: "first", signal })).records.find(
      (item) => item.id === "preview-assigned",
    )?.read,
  ).toBe(true);
  expect(
    (await source.load({ actorUid: "second", signal })).records.find(
      (item) => item.id === "preview-assigned",
    )?.read,
  ).toBe(false);
});
