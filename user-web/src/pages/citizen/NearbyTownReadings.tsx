import { useEffect, useState } from 'react';
import { ChevronRight, CloudRain, TriangleAlert, Waves } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import type { CitizenMapRecord } from '../../components/maps/citizenMapData';
import { mapDestination, navigationOrigin } from '../../app/navigation';
import type { HomeArea } from './homeAreas';
import { nearbyTownReadings } from './nearbyStationReadings';
import { notificationTime } from './notificationData';
import { loadOfficialWarningCache } from './officialWeatherWarnings';
import { nearbyWeatherWarnings } from './nearbyWeatherWarnings';
import { weatherWarningConditions } from './weatherWarningSummary';

type Result = { area: HomeArea; records: CitizenMapRecord[]; warnings: unknown; riverUnavailable: boolean; rainfallUnavailable: boolean; checkedAt: number };
export function NearbyTownReadings({ area }: { area: HomeArea }) {
  const [result, setResult] = useState<Result>();
  const [clock, setClock] = useState(Date.now);
  const [expandedFor, setExpandedFor] = useState<HomeArea>();
  const location = useLocation();
  const volunteer = location.pathname.startsWith('/volunteer/');
  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading || controller.signal.aborted) return;
      loading = true;
      try {
        const [water, rain, warnings] = await Promise.allSettled([
          import('../../components/maps/selangorWaterLevels').then(module => module.loadSelangorWaterLevels(controller.signal)),
          import('../../components/maps/jpsRainfall').then(module => module.loadJpsRainfall(controller.signal)),
          loadOfficialWarningCache(controller.signal),
        ]);
        if (!controller.signal.aborted) {
          setResult({ area, warnings: warnings.status === 'fulfilled' ? warnings.value : null, records: [...(water.status === 'fulfilled' ? water.value.records : []), ...(rain.status === 'fulfilled' ? rain.value.records : [])],
            riverUnavailable: water.status !== 'fulfilled' || !!water.value.riverUnavailable,
            rainfallUnavailable: rain.status !== 'fulfilled' || !!rain.value.rainfallUnavailable, checkedAt: Date.now() });
          setClock(Date.now());
        }
      } finally { loading = false; }
    }
    void load();
    const resume = () => { setClock(Date.now()); if (!document.hidden) void load(); };
    const interval = window.setInterval(resume, 60000);
    document.addEventListener('visibilitychange', resume);
    return () => { controller.abort(); window.clearInterval(interval); document.removeEventListener('visibilitychange', resume); };
  }, [area]);
  const current = result?.area === area ? result : undefined;
  useEffect(() => {
    if (!current) return;
    const now = Date.now();
    const boundaries = current.records.flatMap(record => {
      const observedAt = record.waterLevel?.observedAt ?? record.rainfall?.observedAt;
      const expiry = observedAt ? Date.parse(observedAt) + 30 * 60000 : NaN;
      return Number.isFinite(expiry) && expiry > now ? [expiry] : [];
    });
    const weather = nearbyWeatherWarnings(current.warnings, area, now);
    boundaries.push(...weather.entries.map(item => Date.parse(item.validTo)).filter(value => value > now));
    if (weather.fetchedAt && Date.parse(weather.fetchedAt) + 30 * 60000 > now) boundaries.push(Date.parse(weather.fetchedAt) + 30 * 60000);
    if (!boundaries.length) return;
    const timer = window.setTimeout(() => setClock(Date.now()), Math.max(1, Math.min(...boundaries) - now));
    return () => window.clearTimeout(timer);
  }, [current, clock, area]);
  const nearby = nearbyTownReadings(current?.records ?? [], area, clock);
  const weather = nearbyWeatherWarnings(current?.warnings, area, clock);
  const combined = [
    ...nearby.entries.map(item => ({ kind: 'station' as const, item })),
    ...weather.entries.map(item => ({ kind: 'weather' as const, item })),
  ].sort((a, b) => a.item.distanceKm - b.item.distanceKm || a.kind.localeCompare(b.kind));
  const expanded = expandedFor === area;
  const entries = expanded ? combined : combined.slice(0, 5);
  return <div aria-label="Nearby updates">
    <p className="home-observation-note">Within 30 km of {area} town centre · Official weather warnings and station observations. Warning distances use the nearest covered town centre, not a warning boundary.</p>
    <div className="home-nearby-group" id="nearby-updates-list">
      {!current ? <p className="home-empty-row" role="status">Checking nearby station readings…</p> : <>
        {(current.riverUnavailable || current.rainfallUnavailable) && <p className="home-empty-row" role="status">{current.riverUnavailable && current.rainfallUnavailable ? 'Water-level and rainfall data are unavailable.' : current.riverUnavailable ? 'Water-level data is unavailable.' : 'Rainfall data is unavailable.'}</p>}
        {weather.status !== 'ready' && <p className="home-empty-row" role="status">{weather.status === 'stale' ? 'Official weather warning check is out of date; old warnings are excluded.' : 'Official weather warning check is unavailable.'}</p>}
        {entries.map(entry => entry.kind === 'weather' ? <Link state={navigationOrigin(location)} className="home-nearby-row" key={entry.item.id} to={`${volunteer ? '/volunteer' : ''}/alerts?area=${encodeURIComponent(entry.item.nearestTown)}`}>
          <span className="home-row-icon"><TriangleAlert size={21} aria-hidden="true" /></span>
          <span className="home-row-copy"><strong>Official weather warning · {entry.item.district}</strong><span>{entry.item.title}</span>
            <small>{entry.item.towns.join(', ')}</small><small>Nearest covered town: {entry.item.nearestTown} · {entry.item.distanceKm.toFixed(1)} km</small>
            <small>{weatherWarningConditions(entry.item.detail)}</small><small>MET Malaysia · Valid until {notificationTime(entry.item.validTo)}</small><small>Checked {notificationTime(weather.fetchedAt!)}</small></span>
          <ChevronRight size={17} aria-hidden="true" />
        </Link> : <Link state={navigationOrigin(location)} className="home-nearby-row" key={entry.item.record.id} to={`${volunteer ? '/volunteer' : ''}${mapDestination(area, entry.item.record.kind, entry.item.record.id)}`}>
          <span className="home-row-icon">{entry.item.record.kind === 'station' ? <Waves size={21} aria-hidden="true" /> : <CloudRain size={21} aria-hidden="true" />}</span>
          <span className="home-row-copy"><strong>{entry.item.label}</strong><span>{entry.item.record.title}</span><small>{entry.item.value} · {entry.item.distanceKm.toFixed(1)} km</small><small>JPS · Observed {notificationTime(entry.item.observedAt)}</small></span>
          <ChevronRight size={17} aria-hidden="true" />
        </Link>)}
        {!nearby.entries.length && !(current.riverUnavailable && current.rainfallUnavailable) && <p className="home-empty-row" role="status">{nearby.freshReadings ? 'No elevated water levels or measured rain in the fresh nearby readings.' : 'No fresh station readings available within 30 km. This does not confirm safe conditions.'}</p>}
        {weather.status === 'ready' && !weather.entries.length && <p className="home-empty-row">No matching official weather warnings in the latest nearby check.</p>}
      </>}
    </div>
    {combined.length > 5 && <button type="button" className="nearby-view-all" aria-expanded={expanded} aria-controls="nearby-updates-list" onClick={() => setExpandedFor(expanded ? undefined : area)}>{expanded ? 'Show nearest five' : `View all (${combined.length})`}</button>}
    {current && <p className="home-observation-note">{combined.length > 5 ? `${expanded ? 'Showing all' : 'Nearest 5 of'} ${combined.length} matching updates. ` : ''}Checked {notificationTime(new Date(current.checkedAt).toISOString())}. Observations at least 30 minutes old are excluded.</p>}
  </div>;
}
