// Tests for nearby Town Readings.
import { expect, it } from "vitest";
import type { CitizenMapRecord } from "../../components/maps/citizenMapData";
import { homeAreas } from "./homeAreas";
import {
  nearbyTownReadings,
  preferredTownObservation,
  townDistanceKm,
  type NearbyTownReading,
} from "./nearbyStationReadings";

const now = Date.parse("2026-11-21T08:00:00Z");
const time = new Date(now - 60000).toISOString();
// Handles historical Rain for this feature.
function historicalRain(
  id: string,
  district: string,
  peak: boolean,
  observedAt = new Date(now - 86_400_000).toISOString(),
): NearbyTownReading {
  return {
    record: {
      id,
      kind: "rainfall",
      title: "TEST ONLY " + id,
      position: homeAreas.Klang,
      summary: "",
      meta: "",
      sample: false,
      status: "Observation",
      rainfall: {
        state: "SEL",
        district,
        historicalPeak: peak,
        oneHourMm: peak ? 44 : 0,
        observedAt,
        retrievedAt: time,
      },
    },
    observedAt,
    distanceKm: 1,
    label: "Previous observation",
    value: "TEST ONLY",
  };
}
it("selects the historical peak only for the selected town district", () => {
  const nearest = historicalRain("nearest", "Klang", false);
  const klang = historicalRain("klang-peak", "Klang", true);
  const subang = historicalRain("subang-peak", "Petaling", true);
  expect(
    preferredTownObservation([nearest, subang, klang], "rainfall", "Klang", now)
      ?.record.id,
  ).toBe("klang-peak");
  expect(
    preferredTownObservation(
      [nearest, subang, klang],
      "rainfall",
      "Subang Jaya",
      now,
    )?.record.id,
  ).toBe("subang-peak");
});
it("prefers a current measurement over historical peaks and retains nearest fallback", () => {
  const peak = historicalRain("peak", "Klang", true),
    fresh = historicalRain("fresh", "Klang", false, time);
  expect(
    preferredTownObservation([peak, fresh], "rainfall", "Klang", now)?.record
      .id,
  ).toBe("fresh");
  const nearest = historicalRain("nearest", "Klang", false);
  expect(
    preferredTownObservation([nearest], "rainfall", "Klang", now)?.record.id,
  ).toBe("nearest");
});
// Handles water for this feature.
function water(
  id: string,
  change: Partial<CitizenMapRecord> = {},
): CitizenMapRecord {
  return {
    id,
    kind: "station",
    title: `TEST ONLY ${id}`,
    position: homeAreas.Klang,
    summary: "",
    meta: "",
    status: "Observation",
    sample: false,
    waterLevel: {
      levelM: 4.2,
      observedAt: time,
      retrievedAt: time,
      district: "Klang",
      condition: "warning",
    },
    ...change,
  };
}
it("calculates distance from the selected town and excludes stations outside 30 km", () => {
  expect(townDistanceKm(homeAreas.Klang, homeAreas.Klang)).toBe(0);
  expect(townDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(
    111.195,
    2,
  );
  const result = nearbyTownReadings(
    [
      water("near"),
      water("pj", { position: homeAreas["Petaling Jaya"] }),
      water("far", { position: { lat: 4, lng: 102 } }),
    ],
    "Klang",
    now,
  );
  expect(result.entries.map((entry) => entry.record.id)).toEqual([
    "near",
    "pj",
  ]);
});
it("skips stale, future, missing, normal and sample water readings", () => {
  const stale = water("stale");
  stale.waterLevel!.observedAt = new Date(now - 30 * 60000).toISOString();
  const future = water("future");
  future.waterLevel!.observedAt = new Date(now + 1).toISOString();
  const missing = water("missing");
  missing.waterLevel!.levelM = null;
  const normal = water("normal");
  normal.waterLevel!.condition = "normal";
  const result = nearbyTownReadings(
    [stale, future, missing, normal, water("sample", { sample: true })],
    "Klang",
    now,
  );
  expect(result.entries).toEqual([]);
  expect(result.freshReadings).toBe(1);
});
it("includes positive measured one-hour rainfall without inventing warning severity", () => {
  // Handles rainfall for this feature.
  const rainfall = (id: string, amount: number | null): CitizenMapRecord => ({
    ...water(id),
    kind: "rainfall",
    waterLevel: undefined,
    rainfall: {
      state: "SEL",
      district: "Klang",
      oneHourMm: amount,
      observedAt: time,
      retrievedAt: time,
    },
  });
  const result = nearbyTownReadings(
    [rainfall("wet", 2.1), rainfall("dry", 0), rainfall("missing", null)],
    "Klang",
    now,
  );
  expect(result.entries).toHaveLength(1);
  expect(result.entries[0]).toMatchObject({
    label: "Measured rainfall",
    value: "2.1 mm in the last hour",
    distanceKm: 0,
  });
  expect(result.freshReadings).toBe(2);
});
it("sorts by distance, deduplicates station IDs and retains total count", () => {
  const stations = Array.from({ length: 7 }, (_, index) =>
    water(`station-${index}`, {
      position: {
        lat: homeAreas.Klang.lat + index * 0.001,
        lng: homeAreas.Klang.lng,
      },
    }),
  );
  const result = nearbyTownReadings([...stations, stations[0]], "Klang", now);
  expect(result.entries).toHaveLength(7);
  expect(result.entries[0].record.id).toBe("station-0");
});
