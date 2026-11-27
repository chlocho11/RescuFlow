import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { HomeArea } from './homeAreas';
import { useOfficialWeatherWarnings } from './useOfficialWeatherWarnings';
import { selectedForecastArea } from './selectedForecastArea';
import { InAppNotice } from '../../components/InAppNotice';

export function WeatherWarningNotice({ uid, area, volunteer = false }: { uid?: string; area: HomeArea; volunteer?: boolean }) {
  const { feed } = useOfficialWeatherWarnings(uid ? area : undefined);
  const location = useLocation();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const scope = `rescuflow:weather-read:${uid}:${area}`;
  let stored: string[] = [];
  try { const value: unknown = JSON.parse(localStorage.getItem(scope) || '[]'); if (Array.isArray(value)) stored = value.filter(item => typeof item === 'string'); } catch { /* Session dismissal still works. */ }
  const entries = feed?.status === 'ready' ? feed.entries : [];
  const pending = entries.filter(item => !stored.includes(item.id) && !dismissed.includes(`${scope}:${item.id}`));
  const alerts = volunteer ? "/volunteer/alerts" : "/alerts";
  const reading = (location.pathname === alerts || location.pathname.startsWith(alerts + '/')) &&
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
  return <InAppNotice key={JSON.stringify([scope, pending.map(item => item.id)])} urgent
    label="New official weather warning" closeLabel="Dismiss weather notification"
    title={`${pending[0].title} · ${area}`} onDismiss={reason => {
      if (reason === "close") acknowledge();
      else setDismissed(previous => [...previous, ...pending.map(item => `${scope}:${item.id}`)].slice(-100));
    }}>
    <Link to={`${alerts}?area=${encodeURIComponent(area)}`} onClick={acknowledge}>View warning{pending.length > 1 ? ` (${pending.length})` : ''}</Link>
  </InAppNotice>;
}
