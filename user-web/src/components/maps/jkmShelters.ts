// Logic and data helpers for jkm Shelters.
import type { CitizenMapRecord, CitizenMapSnapshot } from "./citizenMapData";
import { loadMonitoringPayload } from "../../features/monitoring-data/publishedMonitoring";

const clock = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
// Handles numeric for this feature.
const numeric = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
// Handles count for this feature.
const count = (value: unknown): number | null =>
  numeric(value) !== null && Number.isInteger(value) ? (value as number) : null;
// Handles text for this feature.
const text = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";
// Handles updated for this feature.
const updated = (value: unknown): string | null =>
  typeof value === "string" &&
  Number.isFinite(Date.parse(value)) &&
  Date.parse(value) <= Date.now()
    ? value
    : null;

// Handles load Jkm Shelters for this feature.
export async function loadJkmShelters(
  signal: AbortSignal,
): Promise<CitizenMapSnapshot> {
  try {
    const data = await loadMonitoringPayload(
      "pps",
      `${import.meta.env.BASE_URL}data/jkm-shelters.json`,
      signal,
    );
    if (data?.schemaVersion !== 1 || !Array.isArray(data.shelters))
      throw new Error("Invalid shelter data");
    const records: CitizenMapRecord[] = [];
    let invalidActiveRecord = false;
    for (const row of data.shelters) {
      if (!row) {
        invalidActiveRecord = true;
        continue;
      }
      if (row.disaster !== "Banjir" || row.active !== true) continue;
      if (
        !["SEL", "WLH"].includes(row.state) ||
        !/^\d+$/.test(String(row.id)) ||
        !text(row.name) ||
        !text(row.district) ||
        typeof row.lat !== "number" ||
        typeof row.lng !== "number" ||
        !Number.isFinite(row.lat) ||
        !Number.isFinite(row.lng) ||
        row.lat < 2 ||
        row.lat > 4.2 ||
        row.lng < 100 ||
        row.lng > 103 ||
        data.shelters.filter(
          (
            other: {
              id?: unknown;
              state?: unknown;
              active?: unknown;
              disaster?: unknown;
            } | null,
          ) =>
            other?.active === true &&
            other?.disaster === "Banjir" &&
            other?.state === row.state &&
            String(other?.id) === String(row.id),
        ).length !== 1
      ) {
        invalidActiveRecord = true;
        continue;
      }
      const sourceUpdatedAt = updated(row.sourceUpdatedAt);
      const sourceUrl = `https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=${row.state === "SEL" ? "10" : "14"}&b=1`;
      const location = [
        text(row.mukim),
        text(row.district),
        row.state === "SEL" ? "Selangor" : "Kuala Lumpur",
      ]
        .filter(Boolean)
        .join(" · ");
      records.push({
        id: `jkm-${row.state}-${row.id}`,
        kind: "shelter",
        title: text(row.name),
        position: { lat: row.lat, lng: row.lng },
        summary: location,
        meta: sourceUpdatedAt
          ? `JKM · Updated ${clock.format(new Date(sourceUpdatedAt))} MYT`
          : "JKM · Update time unavailable",
        status: "Active",
        sample: false,
        shelter: {
          state: row.state,
          district: text(row.district),
          mukim: text(row.mukim),
          people: count(row.people),
          families: count(row.families),
          occupancyPercent: numeric(row.occupancyPercent),
          openedLabel: text(row.openedLabel) || null,
          sourceUpdatedAt,
          sourceUrl,
        },
      });
    }
    return {
      records,
      status: "ready",
      sheltersUnavailable: invalidActiveRecord,
    };
  } catch (error) {
    if (signal.aborted) throw error;
    return { records: [], status: "ready", sheltersUnavailable: true };
  }
}
