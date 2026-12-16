import { afterEach, expect, it, vi } from "vitest";
import { loadSelangorWaterLevels, waterLevelCondition } from "./selangorWaterLevels";

afterEach(() => vi.unstubAllGlobals());

it.each([[1, "normal"], [2, "alert"], [3, "warning"], [4, "danger"]] as const)("classifies a recent %s m reading using station-specific JPS thresholds", (levelM, expected) => {
  expect(waterLevelCondition({ historyKey: "station", sourceStatus: "read", levelM,
    observedAt: new Date(Date.now() - 60_000).toISOString(), retrievedAt: null,
    thresholds: { alertM: 2, warningM: 3, dangerM: 4 } })).toBe(expected);
});

it("keeps every station, preserves zero and missing values, and shows actual observation dates", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ schemaVersion: 1, retrievedAt: "2026-11-20T02:00:00Z", stations: [
    { gaugeId: "3015402", historyKey: "DESAKEMUNING", levelM: 0, observedAt: "2026-11-20T01:45:00Z", retrievedAt: "2026-11-20T02:00:00Z", sourceStatus: "read" },
    { gaugeId: "0232961WL", historyKey: "27233", levelM: null, observedAt: "2026-11-20T01:45:00Z", retrievedAt: "2026-11-20T02:00:00Z", sourceStatus: "read" },
  ] }));
  const result = await loadSelangorWaterLevels(new AbortController().signal);
  expect(result.records).toHaveLength(68);
  const zero = result.records.find(row => row.id === "jps-DESAKEMUNING")!;
  expect(zero.waterLevel?.levelM).toBe(0);
  expect(zero.meta).toMatch(/JPS · Last observed .*20 Nov 2026/);
  expect(zero.meta).not.toMatch(/snapshot|outdated|stale/i);
  expect(result.records.find(row => row.id === "jps-27233")?.fields).toContainEqual({ label: "Level", value: "Unavailable" });
  expect(result.records.every(row => row.waterLevel?.condition === "unknown")).toBe(true);
});

it("does not colour an old reading green even with station thresholds", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ schemaVersion: 1, retrievedAt: "2020-01-01T02:00:00Z", stations: [
    { gaugeId: "3015402", historyKey: "DESAKEMUNING", levelM: 1, observedAt: "2020-01-01T01:45:00Z", retrievedAt: "2020-01-01T02:00:00Z", sourceStatus: "read", thresholds: { alertM: 2, warningM: 3, dangerM: 4 } },
  ] }));
  const result = await loadSelangorWaterLevels(new AbortController().signal);
  expect(result.records.find(row => row.id === "jps-DESAKEMUNING")?.waterLevel?.condition).toBe("unknown");
});

it("returns unavailable station entries when the manual file cannot load", async () => {
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  const result = await loadSelangorWaterLevels(new AbortController().signal);
  expect(result.records).toHaveLength(68);
  expect(result.records.every(row => row.waterLevel?.levelM === null)).toBe(true);
  expect(result.riverUnavailable).toBe(true);
});


it('includes the verified USJ gauge without inventing a reading or an external gauge ID',async()=>{
 vi.stubGlobal('fetch',async()=>Response.json({schemaVersion:1,stations:[]}));
 const result=await loadSelangorWaterLevels(new AbortController().signal);
 const usj=result.records.find(r=>r.id==='jps-27877')!;
 expect(usj.title).toBe('Sg. Klang di USJ 1 (F2)');expect(usj.waterLevel?.levelM).toBeNull();
 expect(usj.fields).toContainEqual({label:'History key',value:'27877'});
});
