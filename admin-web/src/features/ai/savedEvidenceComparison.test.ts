// Tests for saved Evidence Comparison.
import { expect, it } from "vitest";
import {
  compareSavedData,
  type SavedComparisonData,
} from "./savedEvidenceComparison";
import type { ReviewReport } from "./MessageReview";
import type { CitizenMapRecord } from "../../../../user-web/src/components/maps/citizenMapData";
import { homeAreas } from "../../../../user-web/src/pages/citizen/homeAreas";

const now = Date.parse("2026-12-01T00:00:00Z");
const at = "2026-11-01T00:00:00Z";
const report: ReviewReport = {
  description: "Heavy rain and knee-deep water",
  people: 1,
  emergency: "",
  waterLevel: "knee deep",
  extraHelp: [],
  location: { address: "TEST", confirmed: true, point: homeAreas.Klang },
};
const rain: CitizenMapRecord = {
  id: "test-rain",
  kind: "rainfall",
  title: "TEST rain",
  position: homeAreas.Klang,
  summary: "",
  meta: "",
  status: "",
  sample: false,
  rainfall: {
    state: "SEL",
    district: "Klang",
    oneHourMm: 4,
    observedAt: at,
    retrievedAt: at,
  },
};
const water: CitizenMapRecord = {
  ...rain,
  id: "test-gauge",
  kind: "station",
  title: "TEST gauge",
  rainfall: undefined,
  waterLevel: {
    levelM: 2,
    observedAt: at,
    retrievedAt: at,
    district: "Klang",
    condition: "unknown",
    thresholds: { alertM: 1, warningM: 1.5, dangerM: 3 },
  },
};
const data: SavedComparisonData = {
  rainfall: { status: "ready", records: [rain] },
  water: { status: "ready", records: [water] },
  warnings: [{ warnings_fetched_at: at, selangor_warnings: [] }],
};

it("labels monitoring results by condition, not merely availability", () => {
  const result = compareSavedData(report, { ...data, warnings: [{ warnings_fetched_at: new Date(now).toISOString(), selangor_warnings: [] }] }, now);
  expect(result.checks.map(({ label, tone }) => [label, tone])).toEqual([
    ["Nearest town found", "info"], ["No matching warning", "neutral"],
    ["Rainfall recorded", "neutral"], ["Warning", "warning"],
  ]);
  const danger = compareSavedData(report, {
    ...data,
    rainfall: { status: "ready", records: [{ ...rain, rainfall: { ...rain.rainfall!, oneHourMm: 31 } }] },
    water: { status: "ready", records: [{ ...water, waterLevel: { ...water.waterLevel!, levelM: 3 } }] },
  }, now);
  expect(danger.checks.slice(2).map(({ label, tone }) => [label, tone])).toEqual([["Danger", "danger"], ["Danger", "danger"]]);
  expect(compareSavedData(report, { rainfall: null, water: null, warnings: null }, now).checks.slice(1).every((check) => check.label === "Data unavailable" && check.tone === "neutral")).toBe(true);
});

it("counts old numeric observations only in explicitly saved-data comparison and classifies using the same gauge thresholds", () => {
  const result = compareSavedData(report, data, now);
  expect(result.available).toBe(4);
  expect(result.checks[2].detail).toContain("Rainfall recorded: 4.0 mm");
  expect(result.checks[3].detail).toContain("warning threshold reached");
  expect(result.checks[1].detail).toContain(
    "No matching warning in the saved cache",
  );
  expect(result.checks[2].sources.join(" ")).toContain(at);
});
it.each([
  undefined,
  { address: "TEST", confirmed: false, point: homeAreas.Klang },
  { address: "TEST", confirmed: true, point: { lat: 0, lng: 0 } },
])(
  "does not infer a spatial comparison from absent, unconfirmed or unsupported location",
  (location) => {
    expect(compareSavedData({ ...report, location }, data, now).available).toBe(
      0,
    );
  },
);
it.each([null, NaN, -9999, -1])(
  "rejects invalid rainfall %s while retaining independent inputs",
  (oneHourMm) => {
    const result = compareSavedData(
      report,
      {
        ...data,
        rainfall: {
          status: "ready",
          records: [{ ...rain, rainfall: { ...rain.rainfall!, oneHourMm } }],
        },
      },
      now,
    );
    expect(result.available).toBe(3);
  },
);
it("rejects distant stations and failed feeds", () => {
  const result = compareSavedData(
    report,
    {
      rainfall: {
        status: "ready",
        records: [{ ...rain, position: { lat: 5, lng: 103 } }],
      },
      water: { status: "unavailable", records: [water] },
      warnings: null,
    },
    now,
  );
  expect(result.available).toBe(1);
});
it("uses zero rainfall as a saved observation without declaring the report false", () => {
  const result = compareSavedData(
    report,
    {
      ...data,
      rainfall: {
        status: "ready",
        records: [{ ...rain, rainfall: { ...rain.rainfall!, oneHourMm: 0 } }],
      },
    },
    now,
  );
  expect(result.checks[2].detail).toContain("No rainfall recorded: 0.0 mm");
  expect(result.checks[2].detail).not.toMatch(/fake|disprove|false/i);
});
it("recomputes gauge status from that station thresholds rather than a cached label", () => {
  const result = compareSavedData(
    report,
    {
      ...data,
      water: {
        status: "ready",
        records: [
          {
            ...water,
            waterLevel: {
              ...water.waterLevel!,
              condition: "danger",
              thresholds: { alertM: 10, warningM: 12, dangerM: 14 },
            },
          },
        ],
      },
    },
    now,
  );
  expect(result.checks[3].detail).toContain("below station alert threshold");
  expect(result.checks[3].detail).not.toContain("danger threshold reached");
});
it("rejects future observation times and malformed warning cache even if empty", () => {
  const result = compareSavedData(
    report,
    {
      ...data,
      rainfall: {
        status: "ready",
        records: [
          {
            ...rain,
            rainfall: { ...rain.rainfall!, observedAt: "2099-01-01T00:00:00Z" },
          },
        ],
      },
      warnings: [{ selangor_warnings: [] }],
    },
    now,
  );
  expect(result.available).toBe(2);
  expect(result.checks[1].available).toBe(false);
  expect(result.checks[2].available).toBe(false);
});
