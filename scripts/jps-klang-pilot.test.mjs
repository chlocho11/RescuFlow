import assert from "node:assert/strict";
import test from "node:test";
import { readRiver, readRain, readWarnings } from "./jps-klang-pilot.mjs";

const now = Date.parse("2026-11-09T21:17:00+08:00");

test("uses the cleaned level and retains the latest missing slot", () => {
  const result = readRiver([
    { dt: "09/11/2026 21:00", clean: "2.57", raw: "0", ecm: "2.61" },
    { dt: "09/11/2026 21:15", clean: "-9999", raw: "0", ecm: "0" },
    { dt: "09/11/2026 21:16", clean: "8" },
    { dt: "09/11/2026 21:30", clean: "9" },
  ], now);
  assert.equal(result.latest.meters, null);
  assert.equal(result.latest.observedAt, "2026-11-09T21:15:00+08:00");
  assert.equal(result.lastAvailable.meters, 2.57);
});

test("preserves a numeric cleaned zero and never substitutes raw values", () => {
  const result = readRiver([
    { dt: "09/11/2026 20:45", clean: 0, raw: "3.5" },
    { dt: "09/11/2026 21:00", raw: "3.6" },
  ], now);
  assert.equal(result.latest.meters, null);
  assert.equal(result.lastAvailable.meters, 0);
});

test("preserves measured zero rainfall and rejects missing or offline values", () => {
  const row = ["1", "-", "0232961RF", "-", "Kg. Lombong", "Klang", "09/11/2026 21:00:00",
    "0.5", "0.0", "ON"];
  assert.equal(readRain([row], "0232961RF", now).millimeters, 0);
  assert.equal(readRain([[...row.slice(0, -2), "-9999", "ON"]], "0232961RF", now).millimeters, null);
  assert.equal(readRain([[...row.slice(0, -1), "OFF"]], "0232961RF", now).millimeters, null);
  assert.equal(readRain([row], "another gauge", now).millimeters, null);
});

test("distinguishes an explicit empty warning table from an unavailable source", () => {
  assert.equal(readWarnings([["No flood forecasted"]]).status, "none_listed");
  assert.equal(readWarnings([]).status, "unavailable");
});
