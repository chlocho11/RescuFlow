// Logic and data helpers for citizen Map Data.
// Public page models only, not a Firestore schema or a source of authorisation.
export type CitizenMapKind =
  | "warning"
  | "station"
  | "rainfall"
  | "shelter"
  | "forecast"
  | "case";
export type CitizenMapRecord = {
  id: string;
  kind: CitizenMapKind;
  title: string;
  position: { lat: number; lng: number };
  summary: string;
  meta: string;
  status: string;
  sample: boolean;
  fields?: { label: string; value: string }[];
  detailPath?: string;
  waterLevel?: {
    levelM: number | null;
    thresholds?: { alertM: number; warningM: number; dangerM: number };
    observedAt: string | null;
    retrievedAt: string | null;
    district: string;
    condition: "normal" | "alert" | "warning" | "danger" | "unknown";
  };
  rainfall?: {
    historicalPeak?: boolean;
    historicalArea?: string;
    state: string;
    district: string;
    oneHourMm: number | null;
    observedAt: string | null;
    retrievedAt: string | null;
  };
  shelter?: {
    state: string;
    district: string;
    mukim: string;
    people: number | null;
    families: number | null;
    occupancyPercent: number | null;
    openedLabel: string | null;
    sourceUpdatedAt: string | null;
    sourceUrl: string;
  };
};
type WaterLevel = NonNullable<CitizenMapRecord["waterLevel"]>;

// Handles classify Rainfall for this feature.
export function classifyRainfall(oneHourMm: number | null | undefined) {
  if (oneHourMm == null) return "Unavailable";
  if (oneHourMm > 30) return "Danger";
  if (oneHourMm >= 11) return "Warning";
  return "Normal";
}

// Handles classify Water Level for this feature.
export function classifyWaterLevel(
  levelM: WaterLevel["levelM"],
  thresholds: WaterLevel["thresholds"],
): WaterLevel["condition"] {
  if (levelM === null || !thresholds) return "unknown";
  return levelM >= thresholds.dangerM
    ? "danger"
    : levelM >= thresholds.warningM
      ? "warning"
      : levelM >= thresholds.alertM
        ? "alert"
        : "normal";
}

// Handles station Reading Status for this feature.
export function stationReadingStatus(
  record: Pick<CitizenMapRecord, "waterLevel" | "rainfall">,
  now: number,
) {
  const value = record.waterLevel?.levelM ?? record.rainfall?.oneHourMm;
  const at = Date.parse(
    record.waterLevel?.observedAt ?? record.rainfall?.observedAt ?? "",
  );
  if (value == null || !Number.isFinite(at) || at > now)
    return "No recent data";
  return now - at < 30 * 60_000 ? "Recent" : "Stale";
}

export type CitizenMapSnapshot = {
  records: CitizenMapRecord[];
  status: "ready" | "unavailable";
  snapshotLabel?: string;
  riverUnavailable?: boolean;
  rainfallUnavailable?: boolean;
  sheltersUnavailable?: boolean;
  officialWarningCheck?: { description: string; url: string };
};
export interface CitizenMapSource {
  // Real sources must return public-safe records and enforce publication on the
  // trusted boundary. Never send private requests to the browser to filter here.
  load(input: {
    signal: AbortSignal;
    includeLocalRiver?: boolean;
  }): Promise<CitizenMapSnapshot>;
}
// Handles citizen Map Source for this feature.
export const citizenMapSource: CitizenMapSource = {
  async load({ signal, includeLocalRiver }) {
    if (signal.aborted) return { records: [], status: "unavailable" };
    const measured = includeLocalRiver
      ? await Promise.all([
          import("./selangorWaterLevels").then((module) =>
            module.loadSelangorWaterLevels(signal),
          ),
          import("./jpsRainfall").then((module) =>
            module.loadJpsRainfall(signal),
          ),
          import("./jkmShelters").then((module) =>
            module.loadJkmShelters(signal),
          ),
        ])
      : null;
    const observations: CitizenMapSnapshot | null = measured
      ? {
          ...measured[0],
          rainfallUnavailable: measured[1].rainfallUnavailable,
          sheltersUnavailable: measured[2].sheltersUnavailable,
          records: [
            ...measured[0].records,
            ...measured[1].records,
            ...measured[2].records,
          ],
        }
      : null;
    if (observations) return observations;
    if (!import.meta.env.DEV) return { records: [], status: "unavailable" };
    const [{ awareness }, { publicCases, seed }] = await Promise.all([
      import("../../../../dev-mocks/awareness"),
      import("../../../../dev-mocks/scenario"),
    ]);
    if (signal.aborted) return { records: [], status: "unavailable" };
    const records: CitizenMapRecord[] = awareness
      .filter(
        (item) =>
          item.kind !== "volunteer" &&
          item.kind !== "case" &&
          !(
            includeLocalRiver &&
            (item.kind === "station" ||
              item.kind === "rainfall" ||
              item.kind === "shelter")
          ),
      )
      .map((item) => {
        const record: CitizenMapRecord = {
          ...item,
          title: item.title
            .replace(/^Sample shelter · |^Sample /, "")
            .replace(/^station /, "Station ")
            .replace(/^rainfall station /, "Rainfall station "),
          kind: item.kind as CitizenMapKind,
          sample: true,
          detailPath:
            item.kind === "warning" ? `/alerts/${item.id}` : undefined,
        };
        if (item.kind === "station")
          record.fields = [
            { label: "Station", value: "SJ-01 · Sungai Damansara basin" },
            { label: "Level", value: "4.20 m" },
            { label: "Station status", value: "Alert" },
            { label: "Observed", value: "07:30 MYT" },
            { label: "Source", value: "JPS-style sample" },
          ];
        if (item.kind === "rainfall")
          record.fields = [
            { label: "Rainfall", value: "32 mm" },
            { label: "Period", value: "06:30–07:30 MYT · One hour" },
            { label: "Source", value: "JPS-style sample" },
          ];
        if (item.kind === "warning")
          record.fields = [
            { label: "Area", value: "Subang Jaya" },
            { label: "Issued", value: "08:45 MYT" },
            { label: "Valid until", value: "12:00 MYT" },
            { label: "Source", value: "METMalaysia-style sample" },
          ];
        if (item.kind === "shelter") {
          record.detailPath = undefined;
          record.fields = [
            { label: "Opening", value: "Unverified directory example" },
            { label: "Distance", value: "Not calculated" },
            { label: "Source", value: "Shelter-style sample" },
          ];
        }
        if (item.kind === "station")
          record.summary = "Station datum, not flood depth at a home.";
        return record;
      });
    // Fixed public-safe development cases, isolated from authenticated accounts
    // and raw records. Realtime publication needs a separately connected service.
    for (const item of publicCases(seed()).filter((item) =>
      ["Approved", "Assigned", "En route", "Assistance in progress"].includes(
        item.status,
      ),
    )) {
      records.push({
        id: item.id,
        kind: "case",
        title: item.area,
        position: item.position,
        summary: `${item.people} people reported · ${item.emergency}`,
        meta: `${item.status} · ${item.priority} priority · Approximate area · Sample case`,
        status: item.priority,
        sample: true,
        fields: [
          { label: "Area", value: item.area },
          { label: "People reported", value: String(item.people) },
          { label: "Situation", value: item.emergency },
          { label: "Status", value: item.status },
        ],
      });
    }
    return { records, status: "ready" };
  },
};
