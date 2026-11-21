import { useEffect, useState } from 'react';
import { ChevronRight, CloudRain, Waves } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import type { CitizenMapRecord } from '../../components/maps/citizenMapData';
import { mapDestination } from '../../app/navigation';
import type { HomeArea } from './homeAreas';
import { nearbyTownReadings } from './nearbyStationReadings';
import { notificationTime } from './notificationData';

type Result = { area: HomeArea; records: CitizenMapRecord[]; riverUnavailable: boolean; rainfallUnavailable: boolean; checkedAt: number };
export function NearbyTownReadings({ area }: { area: HomeArea }) {
  const [result, setResult] = useState<Result>();
  const [clock, setClock] = useState(Date.now);
  const location = useLocation();
  const volunteer = location.pathname.startsWith('/volunteer/');
  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading || controller.signal.aborted) return;
      loading = true;
      try {
        const [water, rain] = await Promise.allSettled([
          import('../../components/maps/selangorWaterLevels').then(module => module.loadSelangorWaterLevels(controller.signal)),
          import('../../components/maps/jpsRainfall').then(module => module.loadJpsRainfall(controller.signal)),
        ]);
        if (!controller.signal.aborted) {
          setResult({ area, records: [...(water.status === 'fulfilled' ? water.value.records : []), ...(rain.status === 'fulfilled' ? rain.value.records : [])],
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
    if (!boundaries.length) return;
    const timer = window.setTimeout(() => setClock(Date.now()), Math.max(1, Math.min(...boundaries) - now));
    return () => window.clearTimeout(timer);
  }, [current, clock]);
  const nearby = nearbyTownReadings(current?.records ?? [], area, clock);
  const entries = nearby.entries.slice(0, 5);
  return <div aria-label="Nearby station observations">
    <p className="home-observation-note">Within 10 km of {area} town centre · Station observations, separate from official warnings.</p>
    <div className="home-nearby-group">
      {!current ? <p className="home-empty-row" role="status">Checking nearby station readings…</p> : <>
        {(current.riverUnavailable || current.rainfallUnavailable) && <p className="home-empty-row" role="status">{current.riverUnavailable && current.rainfallUnavailable ? 'Water-level and rainfall data are unavailable.' : current.riverUnavailable ? 'Water-level data is unavailable.' : 'Rainfall data is unavailable.'}</p>}
        {entries.map(item => <Link className="home-nearby-row" key={item.record.id} to={`${volunteer ? '/volunteer' : ''}${mapDestination(area, item.record.kind, item.record.id)}`}>
          <span className="home-row-icon">{item.record.kind === 'station' ? <Waves size={21} aria-hidden="true" /> : <CloudRain size={21} aria-hidden="true" />}</span>
          <span className="home-row-copy"><strong>{item.label}</strong><span>{item.record.title}</span><small>{item.value} · {item.distanceKm.toFixed(1)} km</small><small>JPS · Observed {notificationTime(item.observedAt)}</small></span>
          <ChevronRight size={17} aria-hidden="true" />
        </Link>)}
        {!entries.length && !(current.riverUnavailable && current.rainfallUnavailable) && <p className="home-empty-row" role="status">{nearby.freshReadings ? 'No elevated water levels or measured rain in the fresh nearby readings.' : 'No fresh station readings available within 10 km. This does not confirm safe conditions.'}</p>}
      </>}
    </div>
    {current && <p className="home-observation-note">{nearby.entries.length > 5 ? `Nearest 5 of ${nearby.entries.length} matching readings. ` : ''}Checked {notificationTime(new Date(current.checkedAt).toISOString())}. Observations at least 30 minutes old are excluded.</p>}
  </div>;
}
