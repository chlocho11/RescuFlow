// Logic and data helpers for jps Rainfall.
import stations from "./jpsRainfallStations.json";
import { loadMonitoringPayload } from "../../features/monitoring-data/publishedMonitoring";
import type { CitizenMapRecord, CitizenMapSnapshot } from "./citizenMapData";

const clock = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
type Row = {
  state: string;
  historyKey: string;
  sourceStatus: string;
  oneHourMm: number | null;
  observedAt: string | null;
  retrievedAt?: string | null;
  historicalPeak?: boolean;
  historicalArea?: string;
};
// Handles valid Time for this feature.
const validTime = (value: unknown): value is string =>
  typeof value === "string" &&
  Number.isFinite(Date.parse(value)) &&
  Date.parse(value) <= Date.now();

// Handles load Jps Rainfall for this feature.
export async function loadJpsRainfall(
  signal: AbortSignal,
  publishedPayload?: Record<string, unknown>,
): Promise<CitizenMapSnapshot> {
  let rows: Row[] = [];
  let rainfallUnavailable = false;
  try {
    const data = publishedPayload ?? await loadMonitoringPayload(
      "rainfall",
      `${import.meta.env.BASE_URL}data/jps-rainfall.json`,
      signal,
    );
    if (data?.schemaVersion !== 1 || !Array.isArray(data.stations))
      throw new Error("Invalid rainfall data");
    rows = data.stations;
  } catch (error) {
    if (signal.aborted) throw error;
    rainfallUnavailable = true;
  }
  return {
    status: "ready",
    rainfallUnavailable,
    records: stations.map((station): CitizenMapRecord => {
      const matches = rows.filter(
        (row) =>
          row?.state === station.state && row.historyKey === station.historyKey,
      );
      const row = matches.length === 1 ? matches[0] : undefined;
      const observedAt =
        row && validTime(row.observedAt) ? row.observedAt : null;
      const oneHourMm =
        row?.sourceStatus === "read" &&
        observedAt &&
        Number.isFinite(row.oneHourMm) &&
        row.oneHourMm !== null &&
        row.oneHourMm >= 0
          ? row.oneHourMm
          : null;
      return {
        id: `jps-rain-${station.state}-${station.historyKey}`,
        kind: "rainfall",
        title: station.name,
        position: { lat: station.lat, lng: station.lng },
        summary: "Measured rainfall in the last hour",
        meta: `JPS · Last observed ${observedAt ? `${clock.format(new Date(observedAt))} MYT` : "Unavailable"}`,
        status: "Observation",
        sample: false,
        rainfall: {
          state: station.state,
          district: station.district,
          oneHourMm,
          observedAt,
          historicalPeak: row?.historicalPeak === true,
          historicalArea:
            typeof row?.historicalArea === "string"
              ? row.historicalArea
              : undefined,
          retrievedAt:
            row && validTime(row.retrievedAt) ? row.retrievedAt : null,
        },
        fields: [
          {
            label: "Last hour",
            value:
              oneHourMm === null ? "Unavailable" : `${oneHourMm.toFixed(1)} mm`,
          },
          { label: "District", value: station.district },
          { label: "Source", value: "JPS Public Infobanjir" },
        ],
      };
    }),
  };
}
