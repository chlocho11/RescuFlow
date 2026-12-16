// Tests for jkm Shelters.
import { afterEach, expect, it, vi } from "vitest";
import { loadJkmShelters } from "./jkmShelters";

afterEach(() => vi.unstubAllGlobals());
const example = {
  id: "7902",
  state: "SEL",
  name: "SK Sungai Binjai",
  district: "Klang",
  mukim: "Meru",
  lat: 3.137499,
  lng: 101.438484,
  people: 0,
  families: 0,
  occupancyPercent: 125.5,
  openedLabel: "18 Nov",
  sourceUpdatedAt: "2026-11-20T14:00:00Z",
  sourceUrl: "https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10",
  disaster: "Banjir",
  active: true,
};

it("publishes only active flood PPS with valid coordinates and preserves zero and occupancy above 100%", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({
      schemaVersion: 1,
      shelters: [
        example,
        { ...example, id: "landslide", disaster: "Tanah Runtuh" },
        { ...example, id: "closed", active: false },
        { ...example, id: "wrong-point", lat: 0, lng: 0 },
      ],
    }),
  );
  const result = await loadJkmShelters(new AbortController().signal);
  expect(result.records).toHaveLength(1);
  expect(result.records[0].shelter?.people).toBe(0);
  expect(result.records[0].shelter?.occupancyPercent).toBe(125.5);
  expect(result.records[0].meta).toContain("20 Nov 2026");
  expect(result.records[0]).not.toHaveProperty("disaster");
});

it("distinguishes a verified empty file from failed retrieval without sample fallback", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ schemaVersion: 1, shelters: [] }),
  );
  expect(
    (await loadJkmShelters(new AbortController().signal)).sheltersUnavailable,
  ).toBe(false);
  vi.stubGlobal("fetch", async () => {
    throw new Error("offline");
  });
  const failed = await loadJkmShelters(new AbortController().signal);
  expect(failed.sheltersUnavailable).toBe(true);
  expect(failed.records).toEqual([]);
});

it("does not report zero active shelters when active flood records fail validation", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ schemaVersion: 1, shelters: [{ ...example, lat: null }] }),
  );
  const result = await loadJkmShelters(new AbortController().signal);
  expect(result.records).toEqual([]);
  expect(result.sheltersUnavailable).toBe(true);
});

it("does not turn unknown counts into zeros or replace an unknown update time with the fetch time", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({
      schemaVersion: 1,
      retrievedAt: new Date().toISOString(),
      shelters: [
        {
          ...example,
          people: null,
          families: -1,
          occupancyPercent: "40%",
          sourceUpdatedAt: null,
        },
      ],
    }),
  );
  const result = await loadJkmShelters(new AbortController().signal);
  expect(result.records[0].shelter).toMatchObject({
    people: null,
    families: null,
    occupancyPercent: null,
    sourceUpdatedAt: null,
  });
  expect(result.records[0].meta).toContain("Update time unavailable");
});
