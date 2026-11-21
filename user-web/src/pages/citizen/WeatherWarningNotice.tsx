import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { HomeArea } from './homeAreas';
import { useOfficialWeatherWarnings } from './useOfficialWeatherWarnings';
import { selectedForecastArea } from './selectedForecastArea';

export function WeatherWarningNotice({ uid, area }: { uid?: string; area: HomeArea }) {
  const { feed } = useOfficialWeatherWarnings(uid ? area : undefined);
  const location = useLocation();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const scope = `rescuflow:weather-read:${uid}:${area}`;
  let stored: string[] = [];
  try { const value: unknown = JSON.parse(localStorage.getItem(scope) || '[]'); if (Array.isArray(value)) stored = value.filter(item => typeof item === 'string'); } catch { /* Session dismissal still works. */ }
  const entries = feed?.status === 'ready' ? feed.entries : [];
  const pending = entries.filter(item => !stored.includes(item.id) && !dismissed.includes(`${scope}:${item.id}`));
  const reading = (location.pathname === '/alerts' || location.pathname.startsWith('/alerts/')) &&
    selectedForecastArea(new URLSearchParams(location.search).get('area')) === area;
  function acknowledge() {
    const ids = entries.map(item => item.id);
    try { localStorage.setItem(scope, JSON.stringify([...new Set([...stored, ...ids])].slice(-100))); } catch { /* No storage permission required. */ }
    setDismissed(previous => [...previous, ...ids.map(id => `${scope}:${id}`)].slice(-100));
  }
  useEffect(() => {
    if (!reading || !pending.length) return;
    try { localStorage.setItem(scope, JSON.stringify([...new Set([...stored, ...entries.map(item => item.id)])].slice(-100))); } catch { /* Reading never requires persistent storage. */ }
  });
  if (!uid || reading || !pending.length) return null;
  return <aside className="weather-notice" role="alert" aria-label="New official weather warning">
    <strong>{pending[0].title} · {area}</strong>
    <Link to={`/alerts?area=${encodeURIComponent(area)}`} onClick={acknowledge}>View warning{pending.length > 1 ? ` (${pending.length})` : ''}</Link>
    <button type="button" onClick={acknowledge} aria-label="Dismiss weather notification">Dismiss</button>
  </aside>;
}
