import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import type { OfficialWarningFeed } from './officialWeatherWarnings';
import { homeAreas, type HomeArea } from './homeAreas';
import { notificationTime } from './notificationData';
import { weatherWarningConditions } from './weatherWarningSummary';
import { UpdatedAt } from '../../components/data/UpdatedAt';

// Only an explicit severity in the official headline affects priority.
function warningPriority(title: string) {
  if (/\b(danger|bahaya)\b/i.test(title)) return 2;
  if (/\b(severe|buruk)\b/i.test(title)) return 1;
  return 0;
}

export function OfficialWeatherWarnings({ area, feed, onRetry }: { area: HomeArea; feed: OfficialWarningFeed | null; onRetry(): void }) {
  const district = area === 'Kuala Lumpur' ? 'Kuala Lumpur' : homeAreas[area].district;
  return <section className="official-weather-section" aria-label="Official weather warnings">
    <h2>Official weather warnings</h2><button type="button" onClick={onRetry} disabled={feed?.refreshing}>{feed?.refreshing ? 'Refreshing…' : 'Refresh latest'}</button>{feed?.refreshError && <p role="status">{feed.refreshError}</p>}<p className="official-weather-location">{area}{area !== district ? ` · ${district} district` : ''}</p>
    {!feed ? <p role="status">Checking official weather warnings…</p>
      : feed.status !== 'ready' ? <div className="official-weather-status"><p role="status">{feed.status === 'stale' ? 'Weather warning data is out of date. Stale warnings are not shown.' : 'The official weather warning check is unavailable.'}</p>
        <button type="button" onClick={onRetry} aria-label="Retry official warnings">Try again</button></div>
      : !feed.entries.length ? <p className="official-weather-status">No matching warnings in the latest cached feed.</p>
      : <ul className="notification-list" aria-label="Active official weather warnings">{[...feed.entries].sort((a,b) => warningPriority(b.title) - warningPriority(a.title)).map(warning => <li className="notification-row" key={warning.id}>
        <span className="notification-icon warning" aria-hidden="true"><QuickAccessIcon name="alarm" /></span>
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
