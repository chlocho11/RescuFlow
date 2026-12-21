import { expect, it } from "vitest";
import { warningRecords } from "../../../admin-web/src/pages/dashboardWarnings";
import type { CitizenMapRecord } from "../components/maps/citizenMapData";

it("only returns fresh warning and danger readings and distinguishes unavailable", () => {
  const now = Date.parse("2026-12-21T02:00:00Z");
  const rain = (value: number, observedAt: string, historicalPeak = false) => ({ id: String(value), title: "Gauge", kind: "rainfall", position: { lat: 3, lng: 101 }, rainfall: { oneHourMm: value, observedAt, historicalPeak } }) as CitizenMapRecord;
  const recent = new Date(now - 1000).toISOString();
  const old = new Date(now - 1800000).toISOString();
  expect(warningRecords([rain(0, recent), rain(11, recent), rain(31, recent), rain(60, old), rain(50, recent, true)], "rainfall", now)?.map((r) => r.id)).toEqual(["11", "31"]);
  expect(warningRecords([rain(0, recent)], "rainfall", now)).toEqual([]);
  expect(warningRecords([rain(60, old)], "rainfall", now)).toBeNull();
});

it("requires fresh valid station thresholds for water alerts", () => {
  const now = Date.parse("2026-12-21T02:00:00Z");
  const water = (levelM: number, thresholds = { alertM: 1, warningM: 2, dangerM: 3 }) => ({ id: String(levelM), title: "Gauge", kind: "station", position: { lat: 3, lng: 101 }, waterLevel: { levelM, thresholds, observedAt: new Date(now - 1000).toISOString() } }) as CitizenMapRecord;
  expect(warningRecords([water(1), water(2), water(3)], "water", now)?.map((r) => r.id)).toEqual(["2", "3"]);
  expect(warningRecords([water(3, { alertM: 3, warningM: 2, dangerM: 1 })], "water", now)).toBeNull();
});
