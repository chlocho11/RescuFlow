// Tests for monitoring Alerts.
import { expect, it } from "vitest";
import type { CitizenMapRecord } from "../../components/maps/citizenMapData";
import { homeAreas } from "../../pages/citizen/homeAreas";
import { selectMonitoringAlerts } from "./monitoringAlerts";

const now = Date.parse("2026-12-01T08:00:00Z");
// Handles water for this feature.
function water(
  value: number | null,
  changes: Partial<CitizenMapRecord> = {},
): CitizenMapRecord {
  return {
    id: "water",
    kind: "station",
    title: "River station",
    position: homeAreas.Klang,
    sample: false,
    summary: "",
    meta: "",
    status: "",
    waterLevel: {
      levelM: value,
      thresholds: { alertM: 2, warningM: 3, dangerM: 4 },
      observedAt: new Date(now - 60000).toISOString(),
      retrievedAt: null,
      district: "Klang",
      condition: "normal",
    },
    ...changes,
  };
}
// Handles rain for this feature.
function rain(
  value: number | null,
  changes: Partial<CitizenMapRecord> = {},
): CitizenMapRecord {
  return {
    id: "rain",
    kind: "rainfall",
    title: "Rain station",
    position: homeAreas.Klang,
    sample: false,
    summary: "",
    meta: "",
    status: "",
    rainfall: {
      oneHourMm: value,
      state: "SEL",
      district: "Klang",
      observedAt: new Date(now - 60000).toISOString(),
      retrievedAt: null,
    },
    ...changes,
  };
}
it("uses each water station threshold, including exact boundaries, rather than its supplied condition", () => {
  expect(selectMonitoringAlerts([water(2.999)], "Klang", now)).toEqual([]);
  expect(selectMonitoringAlerts([water(3)], "Klang", now)[0].severity).toBe(
    "warning",
  );
  expect(selectMonitoringAlerts([water(4)], "Klang", now)[0].severity).toBe(
    "danger",
  );
  const changed = water(10);
  changed.waterLevel!.thresholds = { alertM: 20, warningM: 30, dangerM: 40 };
  changed.waterLevel!.condition = "danger";
  expect(selectMonitoringAlerts([changed], "Klang", now)).toEqual([]);
});
it("matches Map rainfall warning and danger boundaries", () => {
  expect(selectMonitoringAlerts([rain(10.999)], "Klang", now)).toEqual([]);
  expect(selectMonitoringAlerts([rain(11)], "Klang", now)[0].severity).toBe(
    "warning",
  );
  expect(selectMonitoringAlerts([rain(30)], "Klang", now)[0].severity).toBe(
    "warning",
  );
  expect(selectMonitoringAlerts([rain(30.001)], "Klang", now)[0].severity).toBe(
    "danger",
  );
});
it("rejects stale, future and absent observation times; the 30-minute boundary is exclusive", () => {
  for (const age of [30 * 60000, 31 * 60000, -1]) {
    const item = water(4);
    item.waterLevel!.observedAt = new Date(now - age).toISOString();
    expect(selectMonitoringAlerts([item], "Klang", now)).toEqual([]);
  }
  const item = water(4);
  item.waterLevel!.observedAt = new Date(now - 30 * 60000 + 1).toISOString();
  expect(selectMonitoringAlerts([item], "Klang", now)).toHaveLength(1);
  for (const stamp of [null, "", "not-a-date"]) {
    item.waterLevel!.observedAt = stamp;
    expect(selectMonitoringAlerts([item], "Klang", now)).toEqual([]);
  }
  expect(selectMonitoringAlerts([water(4)], "Klang", NaN)).toEqual([]);
});
it("rejects missing/nonfinite values, samples and invalid or unordered thresholds", () => {
  for (const value of [null, NaN, Infinity, -Infinity]) {
    expect(
      selectMonitoringAlerts([water(value), rain(value)], "Klang", now),
    ).toEqual([]);
  }
  expect(
    selectMonitoringAlerts(
      [rain(-1), water(4, { sample: true })],
      "Klang",
      now,
    ),
  ).toEqual([]);
  for (const thresholds of [
    undefined,
    { alertM: 3, warningM: 2, dangerM: 4 },
    { alertM: 2, warningM: 4, dangerM: 4 },
    { alertM: 2, warningM: 3, dangerM: Infinity },
  ]) {
    const item = water(4);
    item.waterLevel!.thresholds = thresholds;
    expect(selectMonitoringAlerts([item], "Klang", now)).toEqual([]);
  }
});
it("filters by selected town and returns straight-line station distance", () => {
  expect(selectMonitoringAlerts([water(4)], "Klang", now)[0].distanceKm).toBe(
    0,
  );
  const far = water(4, { position: { lat: 0, lng: 0 } });
  expect(selectMonitoringAlerts([far], "Klang", now)).toEqual([]);
  const north = water(4, {
    position: { lat: homeAreas.Klang.lat + 0.1, lng: homeAreas.Klang.lng },
  });
  expect(selectMonitoringAlerts([north], "Klang", now)).toEqual([]);
  expect(selectMonitoringAlerts([water(4)], "Hulu Bernam", now)).toEqual([]);
});
it("includes stations inside the 10 km radius and excludes stations just beyond it", () => {
  // Handles delta for this feature.
  const delta = (km: number) => ((km / 6371.0088) * 180) / Math.PI;
  // Handles station for this feature.
  const station = (km: number) =>
    water(4, {
      position: {
        lat: homeAreas.Klang.lat + delta(km),
        lng: homeAreas.Klang.lng,
      },
    });
  expect(
    selectMonitoringAlerts([station(9.999999)], "Klang", now),
  ).toHaveLength(1);
  expect(selectMonitoringAlerts([station(10)], "Klang", now)).toHaveLength(1);
  expect(
    selectMonitoringAlerts([station(10.000001)], "Klang", now),
  ).toHaveLength(0);
  for (const position of [
    { lat: NaN, lng: 101 },
    { lat: 91, lng: 101 },
    { lat: 3, lng: 181 },
  ]) {
    expect(
      selectMonitoringAlerts([water(4, { position })], "Klang", now),
    ).toEqual([]);
  }
});
it("selects the latest observation before severity filtering, so a new normal suppresses older danger", () => {
  const normal = water(1);
  normal.waterLevel!.observedAt = new Date(now).toISOString();
  expect(selectMonitoringAlerts([water(4), normal], "Klang", now)).toEqual([]);
  expect(selectMonitoringAlerts([normal, water(4)], "Klang", now)).toEqual([]);
  normal.waterLevel!.levelM = null;
  expect(selectMonitoringAlerts([water(4), normal], "Klang", now)).toEqual([]);
});
it("deduplicates identical observations and skips conflicting duplicate values at the same newest time", () => {
  expect(
    selectMonitoringAlerts([water(4), water(4)], "Klang", now),
  ).toHaveLength(1);
  expect(selectMonitoringAlerts([water(4), water(3)], "Klang", now)).toEqual(
    [],
  );
  const newest = water(4);
  newest.waterLevel!.observedAt = new Date(now).toISOString();
  expect(
    selectMonitoringAlerts([water(4), water(3), newest], "Klang", now),
  ).toHaveLength(1);
});
it("keeps alert identity stable across updated same-status readings, and changes it for escalation or area", () => {
  const first = selectMonitoringAlerts([water(3)], "Klang", now)[0];
  const next = water(3.2);
  next.waterLevel!.observedAt = new Date(now).toISOString();
  expect(selectMonitoringAlerts([next], "Klang", now)[0].id).toBe(first.id);
  expect(selectMonitoringAlerts([water(4)], "Klang", now)[0].id).not.toBe(
    first.id,
  );
  const shared = water(3, { position: homeAreas["Subang Jaya"] });
  expect(selectMonitoringAlerts([shared], "Subang Jaya", now)[0].id).not.toBe(
    first.id,
  );
});
it("sorts danger first, then proximity and station name", () => {
  const rows = [
    rain(11, { id: "warning" }),
    water(4, { id: "z", title: "Zulu" }),
    water(4, { id: "a", title: "Alpha" }),
    water(4, {
      id: "far",
      position: { lat: homeAreas.Klang.lat + 0.01, lng: homeAreas.Klang.lng },
    }),
  ];
  expect(
    selectMonitoringAlerts(rows, "Klang", now).map((row) => row.stationId),
  ).toEqual(["a", "z", "far", "warning"]);
});
