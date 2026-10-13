import { Link, NavLink } from 'react-router'
import { Bell, BookOpen, ChevronDown, ChevronRight, CloudRain, Droplets, HeartPulse, House, Map, MapPin, Menu, Phone, ShieldPlus, TriangleAlert, Waves, Clock3 } from 'lucide-react'
import { citizenHomeData as data } from './citizenHomeData'
import './CitizenHome.css'

export default function CitizenHome({ hasRequest }: { hasRequest: boolean }) {
  return (
    <div className="citizen-home">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="ch-header">
        <MapPin aria-hidden="true" />
        <div className="ch-location"><span>Current Location</span><strong>{data.location}<ChevronDown aria-hidden="true" /></strong></div>
        <span className="ch-mode">Citizen Mode</span>
        <a className="ch-bell" href="#ch-updates" aria-label="View notifications"><Bell aria-hidden="true" /><span /></a>
      </header>
      <main id="main" tabIndex={-1}>
        <h1 className="sr-only">Citizen Home</h1>
        <details className="ch-risk">
          <summary>
            <TriangleAlert aria-hidden="true" />
            <div><h2>Flood risk right now</h2><strong>{data.risk}</strong><p>Heavy rain in your area. Water level is rising.</p></div>
            <span className="ch-detail-link">View Details<ChevronRight aria-hidden="true" /></span>
          </summary>
          <p className="ch-risk-detail">Rainfall: {data.rainfall} mm. Water level: {data.waterLevel} m. Follow local flood alerts and evacuation instructions.</p>
        </details>

        <section className="ch-section" aria-labelledby="ch-conditions">
          <div className="ch-section-heading"><h2 id="ch-conditions">Current Conditions</h2><span>Updated {data.updated}</span></div>
          <dl className="ch-conditions">
            <div><Droplets aria-hidden="true" /><dt>Rainfall</dt><dd>{data.rainfall} <span>mm</span></dd><small>Moderate</small></div>
            <div><Waves aria-hidden="true" /><dt>Water Level</dt><dd>{data.waterLevel} <span>m</span></dd><small className="ch-rising">↗ Rising</small></div>
            <div><CloudRain aria-hidden="true" /><dt>Rain Forecast</dt><dd className="ch-weather-text">Heavy rain</dd><small>Next 3 hours</small></div>
          </dl>
        </section>

        <section className="ch-forecast" aria-labelledby="ch-forecast-title">
          <h2 id="ch-forecast-title">Rain Forecast <span>Next 6 hours</span></h2>
          <ol>{data.forecast.map(({ time, condition, amount }) => <li key={time}><div className="ch-bar-track"><span style={{ height: amount }} /></div><strong>{condition}</strong><span>{time}</span></li>)}</ol>
        </section>

        <section className="ch-section" aria-labelledby="ch-actions">
          <h2 id="ch-actions">Quick Actions</h2>
          <div className="ch-actions">
            <Link to="/citizen/sos" className="ch-action ch-help"><TriangleAlert aria-hidden="true" /><span>I Need Help</span><ChevronRight aria-hidden="true" /></Link>
            <a href="#ch-preparedness" className="ch-action"><ShieldPlus aria-hidden="true" /><span>Preparedness</span><ChevronRight aria-hidden="true" /></a>
          </div>
          {hasRequest && <Link className="ch-request-link" to="/citizen/request">Track your rescue request<ChevronRight aria-hidden="true" /></Link>}
        </section>

        <section className="ch-section" aria-labelledby="ch-nearby">
          <div className="ch-section-heading"><h2 id="ch-nearby">Locations Near You</h2><Link to="/citizen/map">View All Locations<ChevronRight aria-hidden="true" /></Link></div>
          <div className="ch-nearby-list">{data.nearby.map(({ name, rain, risk }) => <Link key={name} to="/citizen/map"><MapPin aria-hidden="true" /><span><strong>{name}, Selangor</strong><small>Rainfall: {rain} · Flood risk: {risk}</small></span><ChevronRight aria-hidden="true" /></Link>)}</div>
        </section>

        <section className="ch-section" aria-labelledby="ch-map-title">
          <div className="ch-section-heading"><h2 id="ch-map-title">Flood Risk Near You</h2><Link to="/citizen/map">View Map<ChevronRight aria-hidden="true" /></Link></div>
          <Link className="ch-map" to="/citizen/map" aria-label="Open flood risk map">
            <img src="/citizen-flood-map.svg" width="520" height="260" alt="Subang Jaya area map showing your location and nearby flood-risk markers" />
            <div className="ch-map-location"><strong>Subang Jaya</strong><span>Moderate risk</span></div>
            <div className="ch-map-legend"><span><i className="ch-high" />High risk</span><span><i className="ch-moderate" />Moderate risk</span><span><i className="ch-low" />Low risk</span></div>
          </Link>
        </section>

        <section id="ch-updates" className="ch-section" aria-labelledby="ch-updates-title">
          <h2 id="ch-updates-title">Latest Updates</h2>
          <div className="ch-updates">{data.updates.map(({ title, description, time, kind }) => <details key={title}><summary><i className={`ch-update-dot ch-${kind}`} /><span><strong>{title}</strong><small>{description}</small></span><time>{time}</time></summary><p>Follow official local alerts for the latest guidance.</p></details>)}</div>
        </section>

        <section id="ch-preparedness" className="ch-section" aria-labelledby="ch-preparedness-title">
          <h2 id="ch-preparedness-title">Flood Preparedness</h2>
          <div className="ch-preparedness">{data.preparedness.map(({ title, summary, detail }, index) => {
            const Icon = [BookOpen, TriangleAlert, HeartPulse][index]
            return <details key={title}><summary><Icon aria-hidden="true" /><strong>{title}</strong><span>{summary}</span><small>View<ChevronRight aria-hidden="true" /></small></summary><p>{detail}</p></details>
          })}</div>
        </section>
      </main>
      <nav className="ch-nav" aria-label="Citizen navigation">
        <NavLink to="/citizen/home"><House aria-hidden="true" /><span>Home</span></NavLink>
        <NavLink to="/citizen/map"><Map aria-hidden="true" /><span>Map</span></NavLink>
        <a className="ch-call" href="tel:999" aria-label="Call emergency services on 999"><span className="ch-call-icon"><Phone aria-hidden="true" /></span><span>Call</span></a>
        <NavLink to="/citizen/request"><Clock3 aria-hidden="true" /><span>Track</span></NavLink>
        <NavLink to="/citizen/account"><Menu aria-hidden="true" /><span>More</span></NavLink>
      </nav>
    </div>
  )
}
