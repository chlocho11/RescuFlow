import { Droplets, TrendingUp } from 'lucide-react'

export default function FloodOverview() {
  return (
    <>
      <section className="flood-card" aria-labelledby="flood-title">
        <div className="section-heading"><h2 id="flood-title">Flood risk right now</h2><span className="sample-label">Sample</span></div>
        <strong className="risk-level">Moderate</strong>
        <p>Illustrative conditions, not an official alert.</p>
      </section>
      <section className="conditions-section" aria-labelledby="conditions-title">
        <h2 id="conditions-title" className="section-title">Current conditions</h2>
        <div className="conditions-card">
          <dl className="conditions-grid">
            <div><dt>Rainfall</dt><dd><strong>32<span>mm</span></strong><small><Droplets aria-hidden="true" />Sample reading</small></dd></div>
            <div><dt>Water level</dt><dd><strong>1.5<span>m</span></strong><small><TrendingUp aria-hidden="true" />Sample reading</small></dd></div>
          </dl>
          <p className="observation-note">No live feed · No GPS captured</p>
        </div>
      </section>
    </>
  )
}
