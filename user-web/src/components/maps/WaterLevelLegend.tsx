import './WaterLevelLegend.css';

export function WaterLevelLegend() {
  return <ul className="water-level-legend" aria-label="Water level status">
    {[
      ['normal', 'Normal'], ['warning', 'Warning'], ['danger', 'Danger'], ['unknown', 'No recent data'],
    ].map(([status, label]) => <li key={status} data-status={status}>
      <span className="water-level-legend-dot" aria-hidden="true" />{label}
    </li>)}
  </ul>;
}
