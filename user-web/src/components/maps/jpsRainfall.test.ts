// Tests for jps Rainfall.
import { afterEach, expect, it, vi } from "vitest";
import { loadJpsRainfall } from "./jpsRainfall";

afterEach(() => vi.unstubAllGlobals());

it("preserves all 306 entries, zero rainfall, region-specific identity and observation dates", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({
      schemaVersion: 1,
      stations: [
        {
          state: "SEL",
          historyKey: "27440",
          sourceStatus: "read",
          oneHourMm: 0,
          observedAt: "2026-11-20T02:00:00Z",
          retrievedAt: "2026-11-20T02:05:00Z",
        },
      ],
    }),
  );
  const result = await loadJpsRainfall(new AbortController().signal);
  expect(result.records).toHaveLength(306);
  expect(new Set(result.records.map((r) => r.id)).size).toBe(306);
  const zero = result.records.find((r) => r.id === "jps-rain-SEL-27440")!;
  expect(zero.rainfall?.oneHourMm).toBe(0);
  expect(zero.meta).toMatch(/JPS · Last observed .*20 Nov 2026/);
  expect(zero.fields).toContainEqual({ label: "Last hour", value: "0.0 mm" });
  expect(
    result.records.filter((r) => r.rainfall?.state === "WLH"),
  ).toHaveLength(63);
  expect(
    result.records.find((r) => r.id !== zero.id)?.rainfall?.oneHourMm,
  ).toBeNull();
});

it("rejects negative, future, malformed and duplicate measurements", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({
      schemaVersion: 1,
      stations: [
        {
          state: "SEL",
          historyKey: "27440",
          sourceStatus: "read",
          oneHourMm: -9999,
          observedAt: "2026-11-20T02:00:00Z",
        },
        {
          state: "SEL",
          historyKey: "27441",
          sourceStatus: "read",
          oneHourMm: 2,
          observedAt: "2099-01-01T00:00:00Z",
        },
        {
          state: "SEL",
          historyKey: "27443",
          sourceStatus: "read",
          oneHourMm: "5",
          observedAt: "2026-11-20T02:00:00Z",
        },
        ...[1, 2].map((oneHourMm) => ({
          state: "SEL",
          historyKey: "27444",
          sourceStatus: "read",
          oneHourMm,
          observedAt: "2026-11-20T02:00:00Z",
        })),
      ],
    }),
  );
  const result = await loadJpsRainfall(new AbortController().signal);
  expect(result.records.every((r) => r.rainfall?.oneHourMm === null)).toBe(
    true,
  );
});

it("keeps station locations and Unavailable readings on file failure", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new Error("offline");
  });
  const result = await loadJpsRainfall(new AbortController().signal);
  expect(result.rainfallUnavailable).toBe(true);
  expect(result.records).toHaveLength(306);
  expect(
    result.records.every((r) =>
      r.fields?.some(
        (f) => f.label === "Last hour" && f.value === "Unavailable",
      ),
    ),
  ).toBe(true);
});

it("retains the chosen historical area peak and its real observation date", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({
      schemaVersion: 1,
      stations: [
        {
          state: "SEL",
          historyKey: "27440",
          sourceStatus: "read",
          oneHourMm: 44,
          observedAt: "2026-11-30T07:15:00+08:00",
          retrievedAt: "2026-12-01T00:40:00Z",
          historicalArea: "Subang Jaya",
          historicalPeak: true,
        },
      ],
    }),
  );
  // Handles record for this feature.
  const record = (
    await loadJpsRainfall(new AbortController().signal)
  ).records.find((row) => row.id === "jps-rain-SEL-27440")!;
  expect(record.rainfall).toMatchObject({
    historicalArea: "Subang Jaya",
    historicalPeak: true,
    oneHourMm: 44,
    observedAt: "2026-11-30T07:15:00+08:00",
  });
});
