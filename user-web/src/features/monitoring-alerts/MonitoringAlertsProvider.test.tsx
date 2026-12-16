// Tests for Monitoring Alerts Provider.
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  MonitoringAlertsProvider,
  useMonitoringAlerts,
  type MonitoringSource,
} from "./MonitoringAlertsProvider";
import { saveForecastArea } from "../../pages/citizen/selectedForecastArea";
import { homeAreas } from "../../pages/citizen/homeAreas";
import type { CitizenMapRecord } from "../../components/maps/citizenMapData";
import { monitoringUpdatedEvent } from "../../components/data/monitoringRefresh";

const now = Date.parse("2026-12-01T03:00:00Z");
// Handles record for this feature.
const record = (area: "Klang" | "Subang Jaya", at = now): CitizenMapRecord => ({
  id: area,
  kind: "rainfall",
  title: `${area} station`,
  position: homeAreas[area],
  status: "Observation",
  sample: false,
  summary: "",
  meta: "",
  rainfall: {
    state: "SEL",
    district: homeAreas[area].district,
    oneHourMm: 32,
    observedAt: new Date(at).toISOString(),
    retrievedAt: new Date(now).toISOString(),
  },
});
// Handles Probe for this feature.
function Probe() {
  const feed = useMonitoringAlerts();
  return (
    <>
      <span>
        {feed.alerts.map((item) => item.stationName).join("|") || "No alerts"}
      </span>
      <span>Groups {feed.noticeGroups.length}</span>
      <span>Unread {feed.unread}</span>
      <button
        onClick={() => feed.acknowledge(feed.alerts.map((item) => item.id))}
      >
        Read alerts
      </button>
    </>
  );
}
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

it("shares fresh alerts, remembers read status and does not carry it into another account", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  const source: MonitoringSource = async () => ({
    records: [record("Klang")],
    unavailable: false,
  });
  const view = render(
    <MonitoringAlertsProvider scope="citizen:first" source={source}>
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await screen.findByText("Klang station");
  expect(screen.getByText("Unread 1")).toBeVisible();
  act(() => screen.getByText("Read alerts").click());
  expect(screen.getByText("Unread 0")).toBeVisible();
  view.rerender(
    <MonitoringAlertsProvider scope="citizen:second" source={source}>
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await waitFor(() => expect(screen.getByText("Unread 1")).toBeVisible());
});

it("withdraws old-town alerts immediately while the next location is loading", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  let calls = 0;
  const source: MonitoringSource = async () =>
    ++calls === 1
      ? { records: [record("Klang")], unavailable: false }
      : new Promise(() => {});
  render(
    <MonitoringAlertsProvider scope="guest" source={source}>
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await screen.findByText("Klang station");
  act(() => saveForecastArea("Subang Jaya"));
  expect(screen.queryByText("Klang station")).toBeNull();
  expect(screen.getByText("No alerts")).toBeVisible();
});

it("removes a warning exactly when its observation becomes stale", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  const source: MonitoringSource = async () => ({
    records: [record("Klang", now - 30 * 60000 + 1000)],
    unavailable: false,
  });
  render(
    <MonitoringAlertsProvider scope="guest" source={source}>
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.getByText("Klang station")).toBeVisible();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(screen.getByText("No alerts")).toBeVisible();
});

it("notifies again after a confirmed normal reading and a new danger crossing", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  let current = record("Klang");
  const source: MonitoringSource = async () => ({
    records: [current],
    unavailable: false,
  });
  render(
    <MonitoringAlertsProvider scope="guest" source={source}>
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await screen.findByText("Klang station");
  act(() => screen.getByText("Read alerts").click());
  expect(screen.getByText("Unread 0")).toBeVisible();
  current = { ...current, rainfall: { ...current.rainfall!, oneHourMm: 0 } };
  act(() => window.dispatchEvent(new Event(monitoringUpdatedEvent)));
  await screen.findByText("No alerts");
  current = record("Klang", now + 1000);
  vi.setSystemTime(now + 1000);
  act(() => window.dispatchEvent(new Event(monitoringUpdatedEvent)));
  await waitFor(() => expect(screen.getByText("Unread 1")).toBeVisible());
});

it("a rainfall failure does not prevent a confirmed water-level clear from rearming", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  const water: CitizenMapRecord = {
    ...record("Klang"),
    kind: "station",
    rainfall: undefined,
    waterLevel: {
      levelM: 4,
      thresholds: { alertM: 2, warningM: 3, dangerM: 4 },
      condition: "danger",
      observedAt: new Date(now).toISOString(),
      retrievedAt: null,
      district: "Klang",
    },
  };
  let current = water;
  let rainFailed = false;
  const source: MonitoringSource = async () => ({
    records: [current],
    unavailable: rainFailed,
    unavailableKinds: rainFailed ? ["rainfall"] : [],
  });
  render(
    <MonitoringAlertsProvider scope="guest" source={source}>
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await screen.findByText("Klang station");
  act(() => screen.getByText("Read alerts").click());
  current = { ...water, waterLevel: { ...water.waterLevel!, levelM: 0 } };
  rainFailed = true;
  act(() => window.dispatchEvent(new Event(monitoringUpdatedEvent)));
  await screen.findByText("No alerts");
  current = water;
  act(() => window.dispatchEvent(new Event(monitoringUpdatedEvent)));
  await waitFor(() => expect(screen.getByText("Unread 1")).toBeVisible());
});

it("keeps a read alert acknowledged across a failed source check and recovery", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  let failed = false;
  const source: MonitoringSource = async () => {
    if (failed) throw new Error("Source unavailable");
    return { records: [record("Klang")], unavailable: false };
  };
  render(
    <MonitoringAlertsProvider scope="guest" source={source}>
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await screen.findByText("Klang station");
  act(() => screen.getByText("Read alerts").click());
  failed = true;
  act(() => window.dispatchEvent(new Event(monitoringUpdatedEvent)));
  await screen.findByText("No alerts");
  failed = false;
  act(() => window.dispatchEvent(new Event(monitoringUpdatedEvent)));
  await screen.findByText("Klang station");
  expect(screen.getByText("Unread 0")).toBeVisible();
});

it("keeps signed-in derived station details but leaves banners and unread to the server feed", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  const source: MonitoringSource = async () => ({
    records: [record("Klang")],
    unavailable: false,
  });
  render(
    <MonitoringAlertsProvider
      scope="citizen:signed-in"
      clientNotices={false}
      source={source}
    >
      <Probe />
    </MonitoringAlertsProvider>,
  );
  await screen.findByText("Klang station");
  expect(screen.getByText("Groups 0")).toBeVisible();
  expect(screen.getByText("Unread 0")).toBeVisible();
});

it("uses session presentation receipts when browser storage is unavailable", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  saveForecastArea("Klang");
  const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("Blocked");
  });
  const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Blocked");
  });
  saveForecastArea("Klang");
  let calls = 0;
  const source: MonitoringSource = async () => {
    calls++;
    return { records: [record("Klang")], unavailable: false };
  };
  try {
    render(
      <MonitoringAlertsProvider scope="guest" source={source}>
        <Probe />
      </MonitoringAlertsProvider>,
    );
    await screen.findByText("Groups 1");
    act(() => window.dispatchEvent(new Event(monitoringUpdatedEvent)));
    await waitFor(() => expect(calls).toBe(2));
    await waitFor(() => expect(screen.getByText("Groups 1")).toBeVisible());
  } finally {
    get.mockRestore();
    set.mockRestore();
  }
});
