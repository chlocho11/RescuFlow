import { readPublishedMonitoring } from "../../../user-web/src/features/monitoring-data/publishedMonitoring";
import { loadJpsRainfall } from "../../../user-web/src/components/maps/jpsRainfall";
import { loadSelangorWaterLevels } from "../../../user-web/src/components/maps/selangorWaterLevels";
import { classifyRainfall, classifyWaterLevel, type CitizenMapRecord } from "../../../user-web/src/components/maps/citizenMapData";

function selectRecords(records: CitizenMapRecord[], kind: "water" | "rainfall", now = Date.now()) {
  let usable = 0;
  let validUntil = Infinity;
  const result = records.filter((record) => {
    const reading = kind === "water" ? record.waterLevel : record.rainfall;
    const at = Date.parse(reading?.observedAt ?? "");
    if (!Number.isFinite(at) || at > now || now - at >= 30 * 60_000) return false;
    if (kind === "rainfall") {
      const rain = record.rainfall;
      if (!rain || rain.historicalPeak || rain.oneHourMm == null || !Number.isFinite(rain.oneHourMm) || rain.oneHourMm < 0) return false;
      usable++;
      validUntil = Math.min(validUntil, at + 30 * 60_000);
      return ["Warning", "Danger"].includes(classifyRainfall(rain.oneHourMm));
    }
    const water = record.waterLevel;
    const t = water?.thresholds;
    if (!water || water.levelM == null || !Number.isFinite(water.levelM) || !t || ![t.alertM, t.warningM, t.dangerM].every(Number.isFinite) || t.alertM >= t.warningM || t.warningM >= t.dangerM) return false;
    usable++;
    validUntil = Math.min(validUntil, at + 30 * 60_000);
    return ["warning", "danger"].includes(classifyWaterLevel(water.levelM, t));
  });
  return { records: usable ? result : null, validUntil: usable ? validUntil : null };
}
export function warningRecords(records: CitizenMapRecord[], kind: "water" | "rainfall", now = Date.now()) { return selectRecords(records, kind, now).records; }

export async function loadDashboardWarnings(signal: AbortSignal) {
  const load = async (kind: "water" | "rainfall") => {
    try {
      const published = await readPublishedMonitoring(kind, signal, true);
      if (!published) return { records: null, validUntil: null };
      const data = kind === "water" ? await loadSelangorWaterLevels(signal, published.payload) : await loadJpsRainfall(signal, published.payload);
      if (kind === "water" ? data.riverUnavailable : data.rainfallUnavailable) return { records: null, validUntil: null };
      return selectRecords(data.records, kind);
    } catch { return { records: null, validUntil: null }; }
  };
  const [water, rainfall] = await Promise.all([load("water"), load("rainfall")]);
  return { water: water.records, rainfall: rainfall.records, waterValidUntil: water.validUntil, rainfallValidUntil: rainfall.validUntil };
}
