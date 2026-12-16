// Logic and data helpers for nearby Station Readings.
import type { CitizenMapRecord } from "../../components/maps/citizenMapData";
import { homeAreas, type HomeArea } from "./homeAreas";

type Point = { lat: number; lng: number };
// Handles nearby Radius Km for this feature.
export const nearbyRadiusKm = 30;
export type NearbyTownReading = {
  record: CitizenMapRecord;
  distanceKm: number;
  label: string;
  value: string;
  observedAt: string;
};
// Handles preferred Town Observation for this feature.
export function preferredTownObservation(
  readings: NearbyTownReading[],
  kind: "rainfall" | "station",
  area: HomeArea,
  now: number,
) {
  const stations = readings.filter((item) => item.record.kind === kind);
  return (
    stations.find((item) => now - Date.parse(item.observedAt) < 30 * 60000) ??
    (kind === "rainfall"
      ? stations.find(
          (item) =>
            item.record.rainfall?.historicalPeak &&
            item.record.rainfall.district === homeAreas[area].district,
        )
      : undefined) ??
    stations[0]
  );
}
// Handles town Distance Km for this feature.
export function townDistanceKm(a: Point, b: Point) {
  if (
    ![a.lat, a.lng, b.lat, b.lng].every(Number.isFinite) ||
    Math.abs(a.lat) > 90 ||
    Math.abs(b.lat) > 90 ||
    Math.abs(a.lng) > 180 ||
    Math.abs(b.lng) > 180
  )
    return Infinity;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}
// Handles nearby Town Readings for this feature.
export function nearbyTownReadings(
  records: CitizenMapRecord[],
  area: HomeArea,
  now: number,
) {
  const entries: NearbyTownReading[] = [],
    seen = new Set<string>();
  let freshReadings = 0;
  for (const record of records) {
    if (record.sample || seen.has(record.id)) continue;
    seen.add(record.id);
    const distanceKm = townDistanceKm(homeAreas[area], record.position);
    if (distanceKm > nearbyRadiusKm) continue;
    const observation =
      record.kind === "station"
        ? record.waterLevel
        : record.kind === "rainfall"
          ? record.rainfall
          : undefined;
    const observedAt = observation?.observedAt;
    if (
      !observedAt ||
      !Number.isFinite(now) ||
      !Number.isFinite(Date.parse(observedAt)) ||
      Date.parse(observedAt) > now ||
      now - Date.parse(observedAt) >= 30 * 60000
    )
      continue;
    if (record.kind === "station" && record.waterLevel) {
      const { levelM, condition } = record.waterLevel;
      if (levelM === null || !Number.isFinite(levelM)) continue;
      freshReadings++;
      if (!["alert", "warning", "danger"].includes(condition)) continue;
      entries.push({
        record,
        distanceKm,
        label: `Water level · ${condition}`,
        value: `${levelM.toFixed(2)} m at station datum`,
        observedAt,
      });
    } else if (record.kind === "rainfall" && record.rainfall) {
      const { oneHourMm } = record.rainfall;
      if (oneHourMm === null || !Number.isFinite(oneHourMm) || oneHourMm < 0)
        continue;
      freshReadings++;
      if (oneHourMm === 0) continue;
      entries.push({
        record,
        distanceKm,
        label: "Measured rainfall",
        value: `${oneHourMm.toFixed(1)} mm in the last hour`,
        observedAt,
      });
    }
  }
  entries.sort(
    (a, b) =>
      a.distanceKm - b.distanceKm ||
      a.record.title.localeCompare(b.record.title),
  );
  return { entries, freshReadings };
}

// Historical observations never enter the current alert selector above.
// Handles last Known Town Readings for this feature.
export function lastKnownTownReadings(
  records: CitizenMapRecord[],
  area: HomeArea,
  now: number,
): NearbyTownReading[] {
  const entries: NearbyTownReading[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    if (record.sample || seen.has(record.id)) continue;
    seen.add(record.id);
    const distanceKm = townDistanceKm(homeAreas[area], record.position);
    const observation =
      record.kind === "station"
        ? record.waterLevel
        : record.kind === "rainfall"
          ? record.rainfall
          : undefined;
    const observedAt = observation?.observedAt;
    if (
      distanceKm > nearbyRadiusKm ||
      !observedAt ||
      !Number.isFinite(Date.parse(observedAt)) ||
      Date.parse(observedAt) > now
    )
      continue;
    const value =
      record.kind === "station"
        ? record.waterLevel?.levelM
        : record.rainfall?.oneHourMm;
    if (
      value == null ||
      !Number.isFinite(value) ||
      (record.kind === "rainfall" && value < 0)
    )
      continue;
    entries.push({
      record,
      distanceKm,
      label: "Previous observation",
      observedAt,
      value:
        record.kind === "station"
          ? `${value.toFixed(2)} m at station datum`
          : `${value.toFixed(1)} mm in the last hour`,
    });
  }
  return entries.sort(
    (a, b) =>
      a.distanceKm - b.distanceKm ||
      a.record.title.localeCompare(b.record.title),
  );
}
// Handles observation Date for this feature.
export function observationDate(value: string, now: number): string {
  // Handles day for this feature.
  const day = (time: number) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kuala_Lumpur",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(time);
  const age =
    day(Date.parse(value)) === day(now - 86400000) ? "Yesterday · " : "";
  return (
    age +
    new Intl.DateTimeFormat("en-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(Date.parse(value)) +
    " MYT"
  );
}
