import { CircleAlert, MapPin, RefreshCw } from "lucide-react";
import { useId } from 'react';
import type { OfficialWarningFeed } from './officialWeatherWarnings';
import { homeAreas, type HomeArea } from './homeAreas';
import { notificationTime } from './notificationData';
import { UpdatedAt } from '../../components/data/UpdatedAt';

// Only an explicit severity in the official headline affects priority.
function warningPriority(title: string) {
  if (/\b(danger|bahaya)\b/i.test(title)) return 2;
  if (/\b(severe|buruk)\b/i.test(title)) return 1;
  return 0;
}

export function OfficialWeatherWarnings({ area, feed, onRetry }: { area: HomeArea; feed: OfficialWarningFeed | null; onRetry(): void }) {
  const historyHeading = useId();
  const district = area === 'Kuala Lumpur' ? 'Kuala Lumpur' : homeAreas[area].district;
  const refreshLabel = feed?.refreshing ? "Refreshing…" : feed?.status === "unavailable" ? "Retry official warnings" : "Refresh latest";
  return <section className="official-weather-section" aria-label="Official weather warnings">
    <header className="official-weather-heading">
      <h2><CircleAlert size={20} aria-hidden="true" />Weather warnings</h2>
      <button className="official-weather-refresh" type="button" aria-label={refreshLabel}
        aria-busy={!!feed?.refreshing} disabled={feed?.refreshing} onClick={onRetry}><RefreshCw size={19} aria-hidden="true" /></button>
    </header>
    <div className="official-weather-card">
    <p className="official-weather-location"><MapPin size={19} aria-hidden="true" />Current location</p>
    <p className="official-weather-town"><strong>{area}</strong>{area !== district && <small>{district} district</small>}</p>
    {feed?.refreshError && <p className="official-weather-status" role="status">{feed.refreshError}</p>}
    {!feed ? <p role="status">Checking official weather warnings…</p>
      : feed.status !== 'ready' ? <p className="official-weather-status" role="status">{feed.status === 'stale' ? 'Weather warning data is out of date. Stale warnings are not shown.' : 'The official weather warning check is unavailable.'}</p>
      : !feed.entries.length ? <p className="official-weather-status">No active official warnings.</p>
      : <ul className="official-weather-active" aria-label="Active official weather warnings">{[...feed.entries].sort((a,b) => warningPriority(b.title) - warningPriority(a.title)).map(warning => <li key={warning.id}>
        <h3>{warning.title}</h3><p>{warning.detail}</p>
        <small>Valid until {notificationTime(warning.validTo)}</small>
        <small><time dateTime={warning.issuedAt}>Issued {notificationTime(warning.issuedAt)}</time> · Valid from {notificationTime(warning.validFrom)}</small>
      </li>)}</ul>}
    <small>MET Malaysia · data.gov.my</small>
    <UpdatedAt value={feed?.fetchedAt} />
    </div>
    <div className="official-weather-history">
      <h3 id={historyHeading}>Previous warnings</h3>
      {feed?.previousEntries?.length ? <ul aria-labelledby={historyHeading}>
        {feed.previousEntries.map(warning => <li key={warning.id}>
          <strong>{/^continuous rain/i.test(warning.title) ? 'Continuous rain warning' : 'Thunderstorms warning'}</strong>
          <small>{area} · Valid until <time dateTime={warning.validTo}>{notificationTime(warning.validTo)}</time></small>
        </li>)}
      </ul> : feed?.status === 'ready' && <p className="official-weather-status">No previous warnings recorded.</p>}
    </div>
  </section>;
}
