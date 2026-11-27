import { CloudLightning, CloudRain, TriangleAlert } from 'lucide-react';
import type { OfficialWarningFeed } from './officialWeatherWarnings';
import { homeAreas, type HomeArea } from './homeAreas';
import { notificationTime } from './notificationData';
import { weatherWarningConditions } from './weatherWarningSummary';
import { UpdatedAt } from '../../components/data/UpdatedAt';

export function OfficialWeatherWarnings({ area, feed, onRetry }: { area: HomeArea; feed: OfficialWarningFeed | null; onRetry(): void }) {
  const district = area === 'Kuala Lumpur' ? 'Kuala Lumpur' : homeAreas[area].district;
  return <section className="official-weather-section" aria-label="Official weather warnings">
    <h2>Official weather warnings</h2><button type="button" onClick={onRetry} disabled={feed?.refreshing}>{feed?.refreshing ? 'Refreshing…' : 'Refresh latest'}</button>{feed?.refreshError && <p role="status">{feed.refreshError}</p>}<p className="official-weather-location">{area}{area !== district ? ` · ${district} district` : ''}</p>
    {!feed ? <p role="status">Checking official weather warnings…</p>
      : feed.status !== 'ready' ? <div className="official-weather-status"><p role="status">{feed.status === 'stale' ? 'Weather warning data is out of date. Stale warnings are not shown.' : 'The official weather warning check is unavailable.'}</p>
        <button type="button" onClick={onRetry} aria-label="Retry official warnings">Try again</button></div>
      : !feed.entries.length ? <p className="official-weather-status">No matching warnings in the latest cached feed.</p>
      : <ul className="notification-list" aria-label="Active official weather warnings">{feed.entries.map(warning => <li className="notification-row" key={warning.id}>
        <span className="notification-icon warning" aria-hidden="true">{/thunder|kilat|petir|lightning/i.test(warning.title) ? <CloudLightning size={25} /> : /rain|hujan/i.test(warning.title) ? <CloudRain size={25} /> : <TriangleAlert size={25} />}</span>
        <div className="notification-copy"><span className="notification-type">Official weather warning</span><h3>{warning.title}</h3>
          <dl className="weather-warning-facts"><div><dt>Area</dt><dd>{area}{area !== district ? ` · ${district} district` : ''}</dd></div>
            <div><dt>Expected</dt><dd>{weatherWarningConditions(warning.detail)}</dd></div></dl>
          <p>Valid until {notificationTime(warning.validTo)}</p>
          <details><summary>Read official warning</summary><p>{warning.detail}</p><p>Valid from {notificationTime(warning.validFrom)}</p></details>
          <time dateTime={warning.issuedAt}>Issued {notificationTime(warning.issuedAt)}</time>
        </div>
      </li>)}</ul>}
    {!!feed?.previousEntries?.length && <details><summary>Previous updates · not active warnings</summary>{feed.previousEntries.map(warning => <article key={warning.id}><strong>{warning.title}</strong><p>{warning.detail}</p><p>Issued {notificationTime(warning.issuedAt)} · Valid until {notificationTime(warning.validTo)}</p></article>)}</details>}
    <small>MET Malaysia · data.gov.my</small>
    <UpdatedAt value={feed?.fetchedAt} />
  </section>;
}
