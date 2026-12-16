// Tests for Monitoring Alert Views.
import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import {
  MonitoringAlertsProvider,
  type MonitoringSource,
} from "./MonitoringAlertsProvider";
import {
  MonitoringAlerts,
  MonitoringAlertNotice,
} from "./MonitoringAlertViews";
import { saveForecastArea } from "../../pages/citizen/selectedForecastArea";
import { homeAreas } from "../../pages/citizen/homeAreas";
import type { CitizenMapRecord } from "../../components/maps/citizenMapData";
import { monitoringUpdatedEvent } from "../../components/data/monitoringRefresh";
afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

// Handles records for this feature.

const records = (): CitizenMapRecord[] => [
  {
    id: "rain",
    kind: "rainfall",
    title: "Rain station",
    position: homeAreas.Klang,
    sample: false,
    status: "Observation",
    summary: "",
    meta: "",
    rainfall: {
      state: "SEL",
      district: "Klang",
      oneHourMm: 11,
      observedAt: new Date().toISOString(),
      retrievedAt: null,
    },
  },
  {
    id: "water",
    kind: "station",
    title: "River station",
    position: homeAreas.Klang,
    sample: false,
    status: "Observation",
    summary: "",
    meta: "",
    waterLevel: {
      levelM: 4,
      thresholds: { alertM: 2, warningM: 3, dangerM: 4 },
      condition: "unknown",
      observedAt: new Date().toISOString(),
      retrievedAt: null,
      district: "Klang",
    },
  },
];

it.each(["/alerts", "/volunteer/alerts"])(
  "shows distinct severity icons, approximate town distance and the correct Map links on %s",
  async (path) => {
    saveForecastArea("Klang");
    const source: MonitoringSource = async () => ({
      records: records(),
      unavailable: false,
    });
    render(
      <MemoryRouter initialEntries={[path]}>
        <MonitoringAlertsProvider scope="test" source={source}>
          <MonitoringAlerts />
        </MonitoringAlertsProvider>
      </MemoryRouter>,
    );
    const danger = await screen.findByRole("link", { name: /River station/ });
    expect(within(danger).getByRole("img", { name: "Danger" })).toBeVisible();
    expect(within(danger).getByText("≈ 0.0 km from Klang")).toBeVisible();
    expect(danger).toHaveAttribute("data-severity", "danger");
    const warning = screen.getByRole("link", { name: /Rain station/ });
    expect(within(warning).getByRole("img", { name: "Warning" })).toBeVisible();
    expect(within(warning).getByText("11.0 mm · 1 hour")).toBeVisible();
    expect(screen.getAllByRole("link")[0]).toBe(danger);
    expect(danger.getAttribute("href")).toMatch(
      path.startsWith("/volunteer") ? /^\/volunteer\/map\?/ : /^\/map\?/,
    );
  },
);

it("can show a nearby danger notice on Track and honours disabled banners", async () => {
  saveForecastArea("Klang");
  const source: MonitoringSource = async () => ({
    records: records(),
    unavailable: false,
  });
  const view = render(
    <MemoryRouter initialEntries={["/track"]}>
      <MonitoringAlertsProvider scope="test" source={source}>
        <MonitoringAlertNotice enabled volunteer={false} />
      </MonitoringAlertsProvider>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: /View alerts/ }),
  ).toHaveAttribute("href", "/alerts");
  expect(screen.getByRole("img", { name: "Danger" })).toBeVisible();
  await act(async () =>
    view.rerender(
      <MemoryRouter initialEntries={["/track"]}>
        <MonitoringAlertsProvider scope="test" source={source}>
          <MonitoringAlertNotice enabled={false} volunteer={false} />
        </MonitoringAlertsProvider>
      </MemoryRouter>,
    ),
  );
  expect(screen.queryByRole("link", { name: /View alerts/ })).toBeNull();
});

it("shows a new danger notice after the previous one timed out and the station returned to normal", async () => {
  vi.useFakeTimers();
  saveForecastArea("Klang");
  const danger = records().filter((item) => item.kind === "station");
  let current = danger;
  const source: MonitoringSource = async () => ({
    records: current,
    unavailable: false,
  });
  render(
    <MemoryRouter initialEntries={["/map"]}>
      <MonitoringAlertsProvider scope="test" source={source}>
        <MonitoringAlertNotice enabled volunteer={false} />
      </MonitoringAlertsProvider>
    </MemoryRouter>,
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.getByRole("link", { name: /View alerts/ })).toBeVisible();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(220);
  });
  expect(screen.queryByRole("link", { name: /View alerts/ })).toBeNull();
  current = [
    { ...danger[0], waterLevel: { ...danger[0].waterLevel!, levelM: 0 } },
  ];
  await act(async () => {
    window.dispatchEvent(new Event(monitoringUpdatedEvent));
    await Promise.resolve();
  });
  current = danger;
  await act(async () => {
    window.dispatchEvent(new Event(monitoringUpdatedEvent));
    await Promise.resolve();
  });
  expect(screen.getByRole("link", { name: /View alerts/ })).toBeVisible();
});
