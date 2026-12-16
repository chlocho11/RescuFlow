// Logic and data helpers for monitoring Alerts.
import {
  classifyRainfall,
  classifyWaterLevel,
  type CitizenMapRecord,
} from "../../components/maps/citizenMapData";
import { homeAreas, type HomeArea } from "../../pages/citizen/homeAreas";
import { townDistanceKm } from "../../pages/citizen/nearbyStationReadings";

export type MonitoringAlert = {
  id: string;
  stationId: string;
  kind: "water" | "rainfall";
  severity: "warning" | "danger";
  stationName: string;
  observedAt: string;
  value: number;
  distanceKm: number;
  area: HomeArea;
};

export type MonitoringObservation = Omit<MonitoringAlert, "severity"> & {
  severity: MonitoringAlert["severity"] | "normal";
};
// Handles monitoring Notification Radius Km for this feature.
export const monitoringNotificationRadiusKm = 10;

type Candidate = {
  record: CitizenMapRecord;
  at: number;
  fingerprint: string;
  conflict: boolean;
};
// Handles observation for this feature.
function observation(record: CitizenMapRecord) {
  return record.kind === "station"
    ? record.waterLevel
    : record.kind === "rainfall"
      ? record.rainfall
      : undefined;
}
// Only source facts relevant to classification/location participate. A cosmetic
// condition label never overrides station-specific numeric thresholds.
// Handles fingerprint for this feature.
function fingerprint(record: CitizenMapRecord) {
  const water = record.waterLevel,
    rain = record.rainfall;
  return JSON.stringify([
    record.kind,
    record.title,
    record.position?.lat,
    record.position?.lng,
    record.kind === "station"
      ? [
          water?.levelM,
          water?.thresholds?.alertM,
          water?.thresholds?.warningM,
          water?.thresholds?.dangerM,
        ]
      : [rain?.oneHourMm, rain?.historicalPeak === true],
  ]);
}

/** Measured nearby-station alerts, not official warnings or flood depth at a home. */
// Handles select Monitoring Observations for this feature.
export function selectMonitoringObservations(
  records: CitizenMapRecord[],
  area: HomeArea,
  now: number,
): MonitoringObservation[] {
  if (!Number.isFinite(now) || !homeAreas[area]) return [];
  const newest = new Map<string, Candidate>();
  for (const record of records) {
    if (
      record.sample ||
      !record.id ||
      (record.kind !== "station" && record.kind !== "rainfall")
    )
      continue;
    const observedAt = observation(record)?.observedAt;
    const at = typeof observedAt === "string" ? Date.parse(observedAt) : NaN;
    if (!Number.isFinite(at) || at > now) continue;
    const key = JSON.stringify([record.kind, record.id]);
    const previous = newest.get(key),
      facts = fingerprint(record);
    if (!previous || at > previous.at)
      newest.set(key, { record, at, fingerprint: facts, conflict: false });
    else if (at === previous.at && facts !== previous.fingerprint)
      previous.conflict = true;
  }
  const alerts: MonitoringObservation[] = [];
  for (const { record, at, conflict } of newest.values()) {
    if (
      conflict ||
      now - at >= 30 * 60000 ||
      !record.position ||
      !record.title?.trim()
    )
      continue;
    const distanceKm = townDistanceKm(homeAreas[area], record.position);
    if (
      !Number.isFinite(distanceKm) ||
      distanceKm > monitoringNotificationRadiusKm
    )
      continue;
    let severity: MonitoringObservation["severity"];
    let value: number;
    const kind = record.kind === "station" ? "water" : "rainfall";
    if (kind === "water") {
      const reading = record.waterLevel;
      const thresholds = reading?.thresholds;
      if (
        reading?.levelM == null ||
        !Number.isFinite(reading.levelM) ||
        !thresholds ||
        ![thresholds.alertM, thresholds.warningM, thresholds.dangerM].every(
          Number.isFinite,
        ) ||
        thresholds.alertM >= thresholds.warningM ||
        thresholds.warningM >= thresholds.dangerM
      )
        continue;
      const condition = classifyWaterLevel(reading.levelM, thresholds);
      severity =
        condition === "danger"
          ? "danger"
          : condition === "warning"
            ? "warning"
            : "normal";
      value = reading.levelM;
    } else {
      const reading = record.rainfall;
      if (
        reading?.oneHourMm == null ||
        !Number.isFinite(reading.oneHourMm) ||
        reading.oneHourMm < 0 ||
        reading.historicalPeak
      )
        continue;
      const condition = classifyRainfall(reading.oneHourMm);
      severity =
        condition === "Danger"
          ? "danger"
          : condition === "Warning"
            ? "warning"
            : "normal";
      value = reading.oneHourMm;
    }
    alerts.push({
      id: JSON.stringify([area, kind, record.id, severity]),
      stationId: record.id,
      kind,
      severity,
      stationName: record.title,
      observedAt: observation(record)!.observedAt!,
      value,
      distanceKm,
      area,
    });
  }
  return alerts.sort(
    (a, b) =>
      Number(b.severity === "danger") - Number(a.severity === "danger") ||
      a.distanceKm - b.distanceKm ||
      a.stationName.localeCompare(b.stationName, "en-MY") ||
      a.id.localeCompare(b.id),
  );
}

// Handles select Monitoring Alerts for this feature.
export function selectMonitoringAlerts(
  records: CitizenMapRecord[],
  area: HomeArea,
  now: number,
): MonitoringAlert[] {
  return selectMonitoringObservations(records, area, now).filter(
    (item): item is MonitoringAlert => item.severity !== "normal",
  );
}
