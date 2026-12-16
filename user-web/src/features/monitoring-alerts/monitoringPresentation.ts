// Logic and data helpers for monitoring Presentation.
import type {
  MonitoringAlert,
  MonitoringObservation,
} from "./monitoringAlerts";
export type MonitoringNotice = {
  id: string;
  kind: MonitoringAlert["kind"];
  severity: MonitoringAlert["severity"];
  warningCount: number;
  dangerCount: number;
  nearest: MonitoringAlert;
  alertIds: string[];
};
export type PresentationState = {
  version: 1;
  stations: Record<string, MonitoringObservation["severity"]>;
  warningAt: Partial<Record<MonitoringAlert["kind"], number>>;
};
// Handles parse Presentation State for this feature.
export function parsePresentationState(
  value: unknown,
): PresentationState | undefined {
  if (!value || typeof value !== "object") return;
  const row = value as PresentationState;
  if (
    row.version !== 1 ||
    !row.stations ||
    !row.warningAt ||
    typeof row.stations !== "object" ||
    typeof row.warningAt !== "object" ||
    Object.values(row.stations).some(
      (s) => !["normal", "warning", "danger"].includes(s),
    ) ||
    Object.values(row.warningAt).some(
      (t) => typeof t !== "number" || !Number.isFinite(t),
    )
  )
    return;
  return row;
}
/** Only confirmed observations change state. Missing/stale readings never rearm. */
// Handles plan Monitoring Notices for this feature.
export function planMonitoringNotices(
  observations: MonitoringObservation[],
  previous: PresentationState | undefined,
  now: number,
) {
  const state: PresentationState = {
    version: 1,
    stations: { ...(previous?.stations ?? {}) },
    warningAt: { ...(previous?.warningAt ?? {}) },
  };
  const eligible = new Set<MonitoringAlert["kind"]>();
  for (const item of observations) {
    const key = JSON.stringify([item.kind, item.stationId]),
      before = state.stations[key];
    state.stations[key] = item.severity;
    if (
      item.severity === "normal" ||
      before === item.severity ||
      (before === "danger" && item.severity === "warning")
    )
      continue;
    if (
      item.severity === "danger" ||
      now - (state.warningAt[item.kind] ?? -Infinity) >= 3600000
    )
      eligible.add(item.kind);
  }
  const notices: MonitoringNotice[] = [];
  for (const kind of eligible) {
    const hazards = observations.filter(
      (item): item is MonitoringAlert =>
        item.kind === kind && item.severity !== "normal",
    );
    if (!hazards.length) continue;
    const dangerCount = hazards.filter(
        (item) => item.severity === "danger",
      ).length,
      warningCount = hazards.length - dangerCount;
    const severity = dangerCount ? "danger" : "warning";
    state.warningAt[kind] = now;
    const nearest = [...hazards].sort(
      (a, b) =>
        a.distanceKm - b.distanceKm || a.stationId.localeCompare(b.stationId),
    )[0];
    notices.push({
      id: JSON.stringify([kind, now, hazards.map((item) => item.id)]),
      kind,
      severity,
      warningCount,
      dangerCount,
      nearest,
      alertIds: hazards.map((item) => item.id),
    });
  }
  notices.sort(
    (a, b) => Number(b.severity === "danger") - Number(a.severity === "danger"),
  );
  return { state, notices };
}
