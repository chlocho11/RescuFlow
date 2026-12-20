import stations from "./selangorJpsStations.json";
import { loadMonitoringPayload } from '../../features/monitoring-data/publishedMonitoring';

import { classifyWaterLevel, type CitizenMapRecord, type CitizenMapSnapshot } from "./citizenMapData";

const clock = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short", year: "numeric",
  hour: "numeric", minute: "2-digit", hour12: true,
});
type Row = {
  historyKey: string; levelM: number | null; observedAt: string | null;
  retrievedAt: string | null; sourceStatus: string;
  thresholds?: { alertM: number; warningM: number; dangerM: number };
};
function validTime(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) && Date.parse(value) <= Date.now();
}
function validThresholds(t: Row["thresholds"]) {
  return t && [t.alertM, t.warningM, t.dangerM].every(Number.isFinite) &&
    t.alertM < t.warningM && t.warningM < t.dangerM ? t : undefined;
}
export function waterLevelCondition(row: Row): NonNullable<CitizenMapRecord["waterLevel"]>["condition"] {
  if (!validTime(row.observedAt) || Date.now() - Date.parse(row.observedAt) >= 30 * 60_000) return "unknown";
  return classifyWaterLevel(row.levelM, validThresholds(row.thresholds));
}
export async function loadSelangorWaterLevels(signal: AbortSignal, publishedPayload?: Record<string, unknown>): Promise<CitizenMapSnapshot> {
  let rows: Row[] = [];
  let unavailable = false;
  try {
    const payload = publishedPayload ?? await loadMonitoringPayload('water',`${import.meta.env.BASE_URL}data/jps-water-levels.json`,signal);
    if (payload?.schemaVersion !== 1 || !Array.isArray(payload.stations)) throw new Error("Invalid water level file");
    rows = payload.stations;
  } catch (error) {
    if (signal.aborted) throw error;
    unavailable = true;
  }
  return {
    status: "ready", riverUnavailable: unavailable,
    officialWarningCheck: {
      description: "Water levels are station observations. Check official JPS Flood Alert separately for warnings.",
      url: "https://publicinfobanjir.water.gov.my/ramalan/amaran-banjir/?lang=en",
    },
    records: stations.map((station): CitizenMapRecord => {
      const matches = rows.filter(row => row?.historyKey === station.historyKey);
      const row = matches.length === 1 ? matches[0] : undefined;
      const observedAt = row && validTime(row.observedAt) ? row.observedAt : null;
      const levelM = row?.sourceStatus === "read" && observedAt && Number.isFinite(row.levelM) && row.levelM !== -9999 ? row.levelM : null;
      const value = levelM === null ? "Unavailable" : `${levelM.toFixed(2)} m`;
      const meta = `JPS · Last observed ${observedAt ? `${clock.format(new Date(observedAt))} MYT` : "Unavailable"}`;
      return {
        id: `jps-${station.historyKey}`, kind: "station", title: station.name,
        position: { lat: station.lat, lng: station.lng }, summary: "Water level at station datum", meta,
        status: "Observation", sample: false,
        waterLevel: { levelM, observedAt, thresholds: validThresholds(row?.thresholds), retrievedAt: row && validTime(row.retrievedAt) ? row.retrievedAt : null,
          district: station.district, condition: row ? waterLevelCondition({ ...row, levelM, observedAt }) : "unknown" },
        fields: [{ label: "Level", value }, { label: "District", value: station.district },
          { label: station.gaugeId ? "River gauge ID" : "History key", value: station.gaugeId ?? station.historyKey }, { label: "Source", value: "JPS Public Infobanjir" }],
      };
    }).sort((a, b) => a.title.localeCompare(b.title, "en-MY")),
  };
}
