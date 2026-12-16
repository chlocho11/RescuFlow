// Tests for App Notifications.
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { AppNotificationNotice } from "./AppNotificationViews";
import {
  AppNotificationsProvider,
  useAppNotifications,
} from "./AppNotifications";
import type {
  AppNotification,
  AppNotificationSnapshot,
  AppNotificationSource,
} from "./appNotificationData";
vi.mock("../../lib/firebase", () => ({ auth: { currentUser: null } }));
vi.mock("../../lib/supabase", () => ({ supabase: {} }));
const reference = "80000000-0000-4000-8000-000000000002";
// Handles event for this feature.
const event = (id: string): AppNotification => ({
  id,
  kind: "chat",
  reference,
  area: null,
  severity: null,
  title: "New rescue message",
  body: "Open your message.",
  details: { messageId: id },
  at: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 60000).toISOString(),
  read: false,
});
// Handles View for this feature.
function View() {
  const feed = useAppNotifications();
  return (
    <>
      <span>Unread {feed.unread}</span>
      <span>{feed.notice?.id ?? "No popup"}</span>
      <button onClick={() => feed.reload()}>Reload</button>
    </>
  );
}
afterEach(() => localStorage.clear());
it("loads history quietly, then announces a new recipient event and acknowledges only loaded chat messages", async () => {
  const first = event("80000000-0000-4000-8000-000000000003");
  const second = event("80000000-0000-4000-8000-000000000004");
  let rows = [first];
  const markRead = vi.fn(async () => {});
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({ status: "ready" as const, records: rows })),
    markRead,
  };
  render(
    <AppNotificationsProvider uid="one" role="citizen" source={source}>
      <View />
    </AppNotificationsProvider>,
  );
  await screen.findByText("Unread 1");
  expect(screen.getByText("No popup")).toBeInTheDocument();
  rows = [second, first];
  act(() => screen.getByRole("button").click());
  await screen.findByText(second.id);
  expect(markRead).not.toHaveBeenCalled();
  act(() =>
    window.dispatchEvent(
      new CustomEvent("rescuflow:chat-visible", {
        detail: { reference, messageIds: [second.id] },
      }),
    ),
  );
  await waitFor(() =>
    expect(markRead).toHaveBeenCalledWith(
      "one",
      [second.id],
      expect.any(AbortSignal),
    ),
  );
  await screen.findByText("Unread 1");
});
it("removes the old account feed immediately", async () => {
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({
      status: "ready" as const,
      records: [event("80000000-0000-4000-8000-000000000003")],
    })),
    markRead: vi.fn(),
  };
  const view = render(
    <AppNotificationsProvider uid="one" role="citizen" source={source}>
      <View />
    </AppNotificationsProvider>,
  );
  await screen.findByText("Unread 1");
  view.rerender(
    <AppNotificationsProvider role="citizen" source={source}>
      <View />
    </AppNotificationsProvider>,
  );
  expect(screen.getByText("Unread 0")).toBeInTheDocument();
});
it("preserves a confirmed read when a poll returns an older unread snapshot", async () => {
  const item = event("80000000-0000-4000-8000-000000000003");
  let finish: (value: {
    status: "ready";
    records: AppNotification[];
  }) => void = () => {};
  let reads = 0;
  const source: AppNotificationSource = {
    load: vi.fn(() =>
      ++reads === 1
        ? Promise.resolve({ status: "ready" as const, records: [item] })
        : new Promise<AppNotificationSnapshot>((resolve) => {
            finish = resolve;
          }),
    ),
    markRead: vi.fn(async () => {}),
  };
  render(
    <AppNotificationsProvider uid="one" role="citizen" source={source}>
      <View />
    </AppNotificationsProvider>,
  );
  await screen.findByText("Unread 1");
  act(() => screen.getByRole("button").click());
  act(() =>
    window.dispatchEvent(
      new CustomEvent("rescuflow:chat-visible", {
        detail: { reference, messageIds: [item.id] },
      }),
    ),
  );
  await screen.findByText("Unread 0");
  await act(async () => finish({ status: "ready", records: [item] }));
  expect(screen.getByText("Unread 0")).toBeInTheDocument();
});
it("retains backend-authorised Admin monitoring areas instead of applying the Citizen town", async () => {
  const item = {
    ...event("80000000-0000-4000-8000-000000000003"),
    kind: "monitoring_water" as const,
    reference: null,
    area: "Subang Jaya",
  };
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({ status: "ready" as const, records: [item] })),
    markRead: vi.fn(),
  };
  // Handles Records for this feature.
  function Records() {
    return <span>Records {useAppNotifications().records.length}</span>;
  }
  render(
    <AppNotificationsProvider uid="admin" role="admin" source={source}>
      <Records />
    </AppNotificationsProvider>,
  );
  await screen.findByText("Records 1");
});
it("does not mark a chat read when the acknowledgement fails", async () => {
  const item = event("80000000-0000-4000-8000-000000000003");
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({ status: "ready" as const, records: [item] })),
    markRead: vi.fn(async () => {
      throw Error("offline");
    }),
  };
  render(
    <AppNotificationsProvider uid="one" role="citizen" source={source}>
      <View />
    </AppNotificationsProvider>,
  );
  await screen.findByText("Unread 1");
  act(() =>
    window.dispatchEvent(
      new CustomEvent("rescuflow:chat-visible", {
        detail: { reference, messageIds: [item.id] },
      }),
    ),
  );
  await waitFor(() => expect(source.markRead).toHaveBeenCalledOnce());
  expect(screen.getByText("Unread 1")).toBeInTheDocument();
});
it("shares presentation receipts across feeds without hiding either unread badge", async () => {
  const first = event("80000000-0000-4000-8000-000000000003");
  const next = event("80000000-0000-4000-8000-000000000004");
  let rows = [first];
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({ status: "ready" as const, records: rows })),
    markRead: vi.fn(),
  };
  render(
    <>
      <AppNotificationsProvider uid="one" role="citizen" source={source}>
        <View />
      </AppNotificationsProvider>
      <AppNotificationsProvider uid="one" role="citizen" source={source}>
        <View />
      </AppNotificationsProvider>
    </>,
  );
  await waitFor(() => expect(screen.getAllByText("Unread 1")).toHaveLength(2));
  rows = [next, first];
  act(() => screen.getAllByRole("button").forEach((button) => button.click()));
  await waitFor(() => expect(screen.getAllByText("Unread 2")).toHaveLength(2));
  expect(screen.getAllByText(next.id)).toHaveLength(1);
});

it("announces one server monitoring group and keeps feed-only capacity changes quiet", async () => {
  let rows: AppNotification[] = [];
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({ status: "ready" as const, records: rows })),
    markRead: vi.fn(),
  };
  render(
    <AppNotificationsProvider uid="one" role="admin" source={source}>
      <View />
    </AppNotificationsProvider>,
  );
  await screen.findByText("Unread 0");
  const grouped: AppNotification = {
    ...event("80000000-0000-4000-8000-000000000009"),
    kind: "monitoring_water",
    reference: null,
    area: "Klang",
    severity: "danger",
    details: { grouped: true, pushEligible: true },
  };
  rows = [grouped];
  act(() => screen.getByRole("button").click());
  await screen.findByText(grouped.id);
  await screen.findByText("Unread 1");
  const quiet: AppNotification = {
    ...grouped,
    id: "80000000-0000-4000-8000-000000000010",
    kind: "pps",
    severity: null,
    details: { grouped: true, pushEligible: false },
  };
  rows = [quiet, grouped];
  act(() => screen.getByRole("button").click());
  await screen.findByText("Unread 2");
  expect(screen.queryByText(quiet.id)).not.toBeInTheDocument();
});

it("honours disabled monitoring banners without suppressing chat notices", async () => {
  let rows: AppNotification[] = [];
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({ status: "ready" as const, records: rows })),
    markRead: vi.fn(),
  };
  render(
    <MemoryRouter>
      <AppNotificationsProvider uid="one" role="admin" source={source}>
        <View />
        <AppNotificationNotice role="admin" monitoringEnabled={false} />
      </AppNotificationsProvider>
    </MemoryRouter>,
  );
  await screen.findByText("Unread 0");
  const grouped: AppNotification = {
    ...event("80000000-0000-4000-8000-000000000011"),
    kind: "monitoring_water",
    reference: null,
    area: "Klang",
    details: { grouped: true, pushEligible: true },
  };
  rows = [grouped];
  act(() => screen.getByRole("button", { name: "Reload" }).click());
  await screen.findByText(grouped.id);
  expect(
    screen.queryByRole("status", { name: "New notification" }),
  ).not.toBeInTheDocument();
  const chat = event("80000000-0000-4000-8000-000000000012");
  rows = [chat, grouped];
  act(() => screen.getByRole("button", { name: "Reload" }).click());
  await screen.findByRole("status", { name: "New notification" });
});

it("does not announce a grouped event from another selected town", async () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  let rows: AppNotification[] = [];
  const source: AppNotificationSource = {
    load: vi.fn(async () => ({ status: "ready" as const, records: rows })),
    markRead: vi.fn(),
  };
  render(
    <AppNotificationsProvider uid="one" role="citizen" source={source}>
      <View />
    </AppNotificationsProvider>,
  );
  await screen.findByText("Unread 0");
  rows = [
    {
      ...event("80000000-0000-4000-8000-000000000013"),
      kind: "monitoring_water",
      reference: null,
      area: "Subang Jaya",
      details: { grouped: true, pushEligible: true },
    },
  ];
  act(() => screen.getByRole("button").click());
  await waitFor(() => expect(source.load).toHaveBeenCalledTimes(2));
  expect(screen.getByText("No popup")).toBeInTheDocument();
  expect(screen.getByText("Unread 0")).toBeInTheDocument();
});
