// Logic and data helpers for saved Evidence Comparison.
import type { ReviewReport } from "./MessageReview";
import { validPoint } from "../../../../user-web/src/pages/citizen/sosModel";
import {
  homeAreas,
  type HomeArea,
} from "../../../../user-web/src/pages/citizen/homeAreas";
import { townDistanceKm } from "../../../../user-web/src/pages/citizen/nearbyStationReadings";
import {
  selectOfficialWeatherWarnings,
  loadOfficialWarningCache,
} from "../../../../user-web/src/pages/citizen/officialWeatherWarnings";
import { loadJpsRainfall } from "../../../../user-web/src/components/maps/jpsRainfall";
import { loadSelangorWaterLevels } from "../../../../user-web/src/components/maps/selangorWaterLevels";
import { readPublishedMonitoring } from "../../../../user-web/src/features/monitoring-data/publishedMonitoring";
import {
  classifyRainfall,
  classifyWaterLevel,
  type CitizenMapRecord,
  type CitizenMapSnapshot,
} from "../../../../user-web/src/components/maps/citizenMapData";

export type SavedComparisonData = {
  rainfall: CitizenMapSnapshot | null;
  water: CitizenMapSnapshot | null;
  warnings: unknown;
};
export type SavedComparisonSource = (
  signal: AbortSignal,
) => Promise<SavedComparisonData>;
export type SavedComparisonCheck = {
  kind: string;
  title: string;
  available: boolean;
  label: string;
  tone: "neutral" | "info" | "warning" | "danger";
  detail: string;
  sources: string[];
};
// Handles saved Comparison Source for this feature.
export const savedComparisonSource: SavedComparisonSource = async (signal) => {
  const results = await Promise.allSettled([
    readPublishedMonitoring("rainfall", signal, true).then((published) =>
      published ? loadJpsRainfall(signal, published.payload) : null,
    ),
    readPublishedMonitoring("water", signal, true).then((published) =>
      published ? loadSelangorWaterLevels(signal, published.payload) : null,
    ),
    loadOfficialWarningCache(signal),
  ]);
  return {
    rainfall: results[0].status === "fulfilled" ? results[0].value : null,
    water: results[1].status === "fulfilled" ? results[1].value : null,
    warnings: results[2].status === "fulfilled" ? results[2].value : null,
  };
};
// Handles valid Time for this feature.
const validTime = (at: string | null | undefined, now: number): at is string =>
  !!at && Number.isFinite(Date.parse(at)) && Date.parse(at) <= now;
// Handles nearest for this feature.
function nearest(
  records: CitizenMapRecord[],
  point: { lat: number; lng: number },
  kind: "rainfall" | "station",
  now: number,
) {
  return records
    .filter((record) => {
      const value =
        kind === "rainfall"
          ? record.rainfall?.oneHourMm
          : record.waterLevel?.levelM;
      const at =
        kind === "rainfall"
          ? record.rainfall?.observedAt
          : record.waterLevel?.observedAt;
      return (
        record.kind === kind &&
        !record.sample &&
        value != null &&
        Number.isFinite(value) &&
        value !== -9999 &&
        (kind !== "rainfall" || value >= 0) &&
        validTime(at, now) &&
        townDistanceKm(point, record.position) <= 30
      );
    })
    .map((record) => ({
      record,
      distance: townDistanceKm(point, record.position),
    }))
    .sort(
      (a, b) =>
        a.distance - b.distance || a.record.id.localeCompare(b.record.id),
    )[0];
}
// Handles compare Saved Data for this feature.
export function compareSavedData(
  report: ReviewReport,
  data: SavedComparisonData,
  now = Date.now(),
) {
  const checks: SavedComparisonCheck[] = [
    ["location", "Location"],
    ["warning", "Official warning"],
    ["rainfall", "Rainfall"],
    ["water_level", "Water level"],
  ].map(([kind, title]) => ({
    kind,
    title,
    available: false,
    label: "Data unavailable",
    tone: "neutral" as const,
    detail:
      "Unavailable: a confirmed location near a supported town is needed.",
    sources: [],
  }));
  const point =
    report.location?.confirmed === true &&
    report.location.point &&
    validPoint(report.location.point)
      ? report.location.point
      : undefined;
  const town =
    point &&
    (Object.keys(homeAreas) as HomeArea[])
      .map((area) => ({
        area,
        distance: townDistanceKm(point, homeAreas[area]),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
  if (!town || town.distance > 10 || !point) return { checks, available: 0 };
  checks[0] = {
    ...checks[0],
    available: true,
    label: "Nearest town found",
    tone: "info",
    detail: `Nearest supported town: ${town.area}, ${town.distance.toFixed(1)} km from the confirmed pin.`,
    sources: [
      "Saved confirmed report coordinates; app supported-town coordinate table. Proximity within 10 km; this does not verify district boundaries.",
    ],
  };
  const warning = selectOfficialWeatherWarnings(data.warnings, town.area, now);
  const entries = [...warning.entries, ...(warning.previousEntries ?? [])];
  checks[1] = {
    ...checks[1],
    available: warning.status !== "unavailable",
    label: warning.status === "unavailable" ? "Data unavailable" : warning.entries.length ? "Warning active" : entries.length ? "Previous warning" : warning.status === "ready" ? "No matching warning" : "Warning status unavailable",
    tone: warning.entries.length ? "warning" : "neutral",
    detail:
      warning.status === "unavailable"
        ? "Warning cache unavailable or invalid."
        : entries.length
          ? `Saved warning context for ${homeAreas[town.area].district}: ${entries.map((entry) => entry.title).join("; ")}.`
          : `No matching warning in the saved cache for ${homeAreas[town.area].district}.`,
    sources: warning.fetchedAt
      ? [
          `MET Malaysia public app cache; fetched ${warning.fetchedAt}`,
          ...entries.map(
            (entry) =>
              `${entry.title}: ${entry.detail} Issued ${entry.issuedAt}; valid ${entry.validFrom} to ${entry.validTo}`,
          ),
        ]
      : [],
  };
  const rain =
    data.rainfall?.status === "ready" && !data.rainfall.rainfallUnavailable
      ? nearest(data.rainfall.records, point, "rainfall", now)
      : undefined;
  checks[2].detail =
    "No valid numeric saved rainfall observation within 30 km.";
  if (rain) {
    const value = rain.record.rainfall!;
    const condition = classifyRainfall(value.oneHourMm);
    checks[2] = {
      ...checks[2],
      available: true,
      label: condition === "Normal" ? (value.oneHourMm === 0 ? "No rainfall recorded" : "Rainfall recorded") : condition,
      tone: condition === "Danger" ? "danger" : condition === "Warning" ? "warning" : "neutral",
      detail: `${value.oneHourMm! > 0 ? "Rainfall recorded" : "No rainfall recorded"}: ${value.oneHourMm!.toFixed(1)} mm in one hour at ${rain.record.title}, ${rain.distance.toFixed(1)} km away.`,
      sources: [
        `JPS Public Infobanjir · ${rain.record.title}; observed ${value.observedAt}; retrieved ${value.retrievedAt ?? "unknown"}`,
      ],
    };
  }
  const water =
    data.water?.status === "ready" && !data.water.riverUnavailable
      ? nearest(data.water.records, point, "station", now)
      : undefined;
  checks[3].detail =
    "No valid numeric saved water-level observation within 30 km.";
  if (water) {
    const value = water.record.waterLevel!,
      thresholds = value.thresholds;
    const validThresholds =
      thresholds &&
      [thresholds.alertM, thresholds.warningM, thresholds.dangerM].every(
        Number.isFinite,
      ) &&
      thresholds.alertM < thresholds.warningM &&
      thresholds.warningM < thresholds.dangerM
        ? thresholds
        : undefined;
    const condition = classifyWaterLevel(value.levelM, validThresholds);
    const label =
      condition === "unknown"
        ? "station thresholds unavailable"
        : condition === "normal"
          ? "below station alert threshold"
          : `${condition} threshold reached`;
    checks[3] = {
      ...checks[3],
      available: true,
      label: condition === "unknown" ? "Thresholds unavailable" : condition === "normal" ? "Below alert level" : condition === "alert" ? "Alert" : condition === "warning" ? "Warning" : "Danger",
      tone: condition === "danger" ? "danger" : condition === "warning" || condition === "alert" ? "warning" : "neutral",
      detail: `Saved gauge: ${value.levelM!.toFixed(2)} m at station datum, ${label}, at ${water.record.title}, ${water.distance.toFixed(1)} km away.`,
      sources: [
        `JPS Public Infobanjir · ${water.record.title}; observed ${value.observedAt}; retrieved ${value.retrievedAt ?? "unknown"}`,
        ...(validThresholds
          ? [
              `Same-station thresholds: alert ${validThresholds.alertM} m; warning ${validThresholds.warningM} m; danger ${validThresholds.dangerM} m.`,
            ]
          : []),
      ],
    };
  }
  return {
    checks,
    available: checks.filter((check) => check.available).length,
  };
}
