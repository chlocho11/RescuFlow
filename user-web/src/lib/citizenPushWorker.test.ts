// Tests for citizen Push Worker.
/// <reference types="node" />
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { expect, it, vi } from "vitest";

// Handles worker for this feature.

function worker(
  options: {
    scope?: string;
    windows?: { url: string; focus: () => Promise<void> }[];
  } = {},
) {
  const listeners: Record<string, (event: unknown) => void> = {};
  const showNotification = vi.fn(async () => {}),
    openWindow = vi.fn(async () => {});
  const skipWaiting = vi.fn(async () => {}),
    claim = vi.fn(async () => {});
  vm.runInNewContext(readFileSync("public/citizen-push-worker.js", "utf8"), {
    URL,
    URLSearchParams,
    self: {
      skipWaiting,
      addEventListener: (name: string, listener: (event: unknown) => void) => {
        listeners[name] = listener;
      },
      registration: {
        scope: options.scope ?? "https://app.example.test/",
        showNotification,
      },
      clients: {
        claim,
        matchAll: async () => options.windows ?? [],
        openWindow,
      },
    },
  });
  return { listeners, showNotification, openWindow, skipWaiting, claim };
}
it("displays weather notifications with a dedicated title and same-app Alerts destination", async () => {
  const w = worker();
  let task: Promise<unknown> | undefined;
  w.listeners.push({
    data: {
      json: () => ({
        body: "Klang: thunderstorm warning",
        kind: "weather",
        tag: "weather-test",
        area: "Klang",
      }),
    },
    waitUntil: (value: Promise<unknown>) => {
      task = value;
    },
  });
  await task;
  expect(w.showNotification).toHaveBeenCalledWith(
    "RescuFlow weather warning",
    expect.objectContaining({
      body: "Klang: thunderstorm warning",
      data: { path: "alerts?area=Klang" },
    }),
  );
  w.listeners.notificationclick({
    notification: { data: { path: "alerts?area=Klang" }, close: vi.fn() },
    waitUntil: (value: Promise<unknown>) => {
      task = value;
    },
  });
  await task;
  expect(w.openWindow).toHaveBeenCalledWith(
    "https://app.example.test/alerts?area=Klang",
  );
});
it("preserves SOS tracking and refuses arbitrary external notification-click destinations", async () => {
  const w = worker();
  let task: Promise<unknown> | undefined;
  w.listeners.notificationclick({
    notification: { data: { path: "https://evil.example/" }, close: vi.fn() },
    waitUntil: (value: Promise<unknown>) => {
      task = value;
    },
  });
  await task;
  expect(w.openWindow).toHaveBeenCalledWith("https://app.example.test/track");
});
it("activates the weather-capable worker for existing open tabs", async () => {
  const w = worker();
  const pending: Promise<unknown>[] = [];
  const event = { waitUntil: (task: Promise<unknown>) => pending.push(task) };
  w.listeners.install(event);
  w.listeners.activate(event);
  await Promise.all(pending);
  expect(w.skipWaiting).toHaveBeenCalledOnce();
  expect(w.claim).toHaveBeenCalledOnce();
});
it("does not show an already expired weather warning after delayed delivery", () => {
  const w = worker();
  w.listeners.push({
    data: {
      json: () => ({
        kind: "weather",
        area: "Klang",
        body: "Expired TEST ONLY",
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      }),
    },
    waitUntil: vi.fn(),
  });
  expect(w.showNotification).not.toHaveBeenCalled();
});
it.each(["2000-01-01T00:00:00Z", "invalid-date"])(
  "rejects expired or malformed SOS expiry %s",
  (expiresAt) => {
    const w = worker();
    w.listeners.push({
      data: { json: () => ({ body: "Old SOS update", expiresAt }) },
      waitUntil: vi.fn(),
    });
    expect(w.showNotification).not.toHaveBeenCalled();
  },
);
it("continues displaying legacy SOS updates without expiry", async () => {
  const w = worker();
  let task: Promise<unknown> | undefined;
  w.listeners.push({
    data: { json: () => ({ body: "Mission accepted" }) },
    waitUntil: (value: Promise<unknown>) => {
      task = value;
    },
  });
  await task;
  expect(w.showNotification).toHaveBeenCalledWith(
    "RescuFlow SOS update",
    expect.objectContaining({ data: { path: "track" } }),
  );
});

const reference = "70000000-0000-4000-8000-000000000001";
// Handles generic for this feature.
const generic = (path = `/chat/${reference}`, kind = "chat") => ({
  version: 1,
  id: reference,
  kind,
  title: "RescuFlow · New message",
  body: "Open RescuFlow to read your message.",
  path,
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  tag: `rescuflow-event-${reference}`,
});

it.each(["/alerts", "/volunteer/alerts", "/admin/alerts"])(
  "displays PPS only at an Alerts destination: %s",
  async (path) => {
    const w = worker();
    let task: Promise<unknown> | undefined;
    w.listeners.push({
      data: { json: () => generic(path, "pps") },
      waitUntil: (value: Promise<unknown>) => {
        task = value;
      },
    });
    await task;
    expect(w.showNotification).toHaveBeenCalledOnce();
  },
);

it("rejects a PPS payload routed to a private chat", () => {
  const w = worker();
  w.listeners.push({
    data: { json: () => generic(`/chat/${reference}`, "pps") },
    waitUntil: vi.fn(),
  });
  expect(w.showNotification).not.toHaveBeenCalled();
});

it.each([
  `/chat/${reference}`,
  `/volunteer/chat/${reference}`,
  "/volunteer/missions",
  "/admin/sos",
  `/admin/sos/${reference}`,
  "/admin/alerts",
  "/alerts",
  "/volunteer/alerts",
  `/volunteer/missions?case=${reference}&tab=active`,
  `/volunteer/missions?case=${reference}&tab=available`,
])(
  "displays versioned notifications and opens an allowed destination: %s",
  async (path) => {
    const w = worker();
    let task: Promise<unknown> | undefined;
    w.listeners.push({
      data: { json: () => generic(path) },
      waitUntil: (value: Promise<unknown>) => {
        task = value;
      },
    });
    await task;
    expect(w.showNotification).toHaveBeenCalledOnce();
    w.listeners.notificationclick({
      notification: { data: { path }, close: vi.fn() },
      waitUntil: (value: Promise<unknown>) => {
        task = value;
      },
    });
    await task;
    expect(w.openWindow).toHaveBeenCalledWith(
      `https://app.example.test${path}`,
    );
  },
);

it.each([
  "//evil.example/",
  "https://evil.example/",
  "/admin/../track",
  "/volunteer\\missions",
  "/alerts#evil",
  "/alerts?secret=1",
  `/volunteer/missions?case=${reference}&tab=active&tab=available`,
  `/volunteer/missions?case=${reference}&case=${reference}&tab=active`,
  `/volunteer/missions?case=${reference}&tab=evil`,
  `/volunteer/missions?case=bad&tab=active`,
  `/volunteer/missions?case=${reference}&tab=active&extra=1`,
  "/chat/not-a-uuid",
])("rejects unsafe versioned destination: %s", (path) => {
  const w = worker();
  w.listeners.push({ data: { json: () => generic(path) }, waitUntil: vi.fn() });
  expect(w.showNotification).not.toHaveBeenCalled();
});

it.each([
  { version: 2 },
  { kind: "unknown" },
  { id: "invalid" },
  { expiresAt: "invalid" },
  { expiresAt: new Date(Date.now() - 1000).toISOString() },
  { expiresAt: undefined },
  { severity: "unknown" },
  { tag: "not-stable" },
])(
  "rejects malformed versioned payload without treating it as legacy: %j",
  (changes) => {
    const w = worker();
    w.listeners.push({
      data: { json: () => ({ ...generic(), ...changes }) },
      waitUntil: vi.fn(),
    });
    expect(w.showNotification).not.toHaveBeenCalled();
  },
);

it.each(["volunteer", "admin"])(
  "routes legacy weather for a known %s role",
  async (role) => {
    const w = worker();
    let task: Promise<unknown> | undefined;
    const path = `${role}/alerts?area=Klang`;
    w.listeners.push({
      data: {
        json: () => ({
          kind: "weather",
          role,
          body: "Klang: warning",
          area: "Klang",
        }),
      },
      waitUntil: (value: Promise<unknown>) => {
        task = value;
      },
    });
    await task;
    expect(w.showNotification).toHaveBeenCalledWith(
      "RescuFlow weather warning",
      expect.objectContaining({ data: { path } }),
    );
    w.listeners.notificationclick({
      notification: { data: { path }, close: vi.fn() },
      waitUntil: (value: Promise<unknown>) => {
        task = value;
      },
    });
    await task;
    expect(w.openWindow).toHaveBeenCalledWith(
      `https://app.example.test/${path}`,
    );
  },
);

it("focuses an existing same-origin Admin destination even with a nested worker scope", async () => {
  const focus = vi.fn(async () => {});
  const w = worker({
    scope: "https://app.example.test/admin/",
    windows: [{ url: "https://app.example.test/admin/sos", focus }],
  });
  let task: Promise<unknown> | undefined;
  w.listeners.notificationclick({
    notification: { data: { path: "/admin/sos" }, close: vi.fn() },
    waitUntil: (value: Promise<unknown>) => {
      task = value;
    },
  });
  await task;
  expect(focus).toHaveBeenCalledOnce();
  expect(w.openWindow).not.toHaveBeenCalled();
});

it.each([
  "alerts?area=Klang&area=Subang",
  "admin/alerts?area=Klang&other=evil",
  "volunteer/alerts?area=%00",
  `/volunteer/missions?case=${reference}&tab=active#fragment`,
])("rejects malicious click destinations: %s", async (path) => {
  const w = worker();
  let task: Promise<unknown> | undefined;
  w.listeners.notificationclick({
    notification: { data: { path }, close: vi.fn() },
    waitUntil: (value: Promise<unknown>) => {
      task = value;
    },
  });
  await task;
  expect(w.openWindow).toHaveBeenCalledWith("https://app.example.test/track");
});
