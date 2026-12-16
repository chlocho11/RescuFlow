// UI component for Station Gauge.
import type { CitizenMapRecord } from "./citizenMapData";
import "./StationGauge.css";

// Handles Station Gauge for this feature.
export function StationGauge({
  reading,
}: {
  reading: NonNullable<CitizenMapRecord["waterLevel"]>;
}) {
  const { thresholds, condition, levelM } = reading;
  if (!thresholds) return <span className="station-gauge" aria-hidden="true" />;
  const { alertM, warningM, dangerM } = thresholds;
  // Handles margin for this feature.
  const margin = (dangerM - alertM) * 0.4;
  const min = Math.min(0, levelM ?? 0, alertM - margin);
  const max = Math.max(
    levelM ?? 0,
    dangerM + margin,
    dangerM + (dangerM - min) * 0.18,
  );
  // Handles position for this feature.
  const position = (value: number) => (100 * (value - min)) / (max - min) + "%";
  return (
    <span
      className="station-gauge"
      data-condition={levelM === null ? "unknown" : condition}
      aria-hidden="true"
    >
      {levelM !== null && (
        <span
          className="station-gauge-fill"
          style={{ width: position(levelM) }}
        />
      )}
      <i className="gauge-alert" style={{ left: position(alertM) }} />
      <i className="gauge-warning" style={{ left: position(warningM) }} />
      <i className="gauge-danger" style={{ left: position(dangerM) }} />
      <span
        className="gauge-label gauge-alert-label"
        style={{ left: position(alertM) }}
      >
        {alertM.toFixed(2)}
      </span>
      <span
        className="gauge-label gauge-warning-label"
        style={{ left: position(warningM) }}
      >
        {warningM.toFixed(2)}
      </span>
      <span
        className="gauge-label gauge-danger-label"
        style={{ left: position(dangerM) }}
      >
        {dangerM.toFixed(2)}
      </span>
    </span>
  );
}
