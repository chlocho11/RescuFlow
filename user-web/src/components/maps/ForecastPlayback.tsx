import { Pause, Play, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { RainForecastState } from './rainForecast';

const stamp = new Intl.DateTimeFormat('en-MY', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
function time(value: string | undefined) { return value && Number.isFinite(Date.parse(value)) ? `${stamp.format(new Date(value))} MYT` : ''; }

export function ForecastPlayback({ state, onHour, onPlaying, onRetry, onClose }: {
  state: RainForecastState | null;
  onHour(index: number): void;
  onPlaying(playing: boolean): void;
  onRetry(): void;
  onClose(): void;
}) {
  const times = state?.times ?? [];
  const active = times[state?.index ?? 0];
  const available = state?.status === 'ready' && times.length > 0;
  return <section className="citizen-map-forecast" aria-label="Rain forecast playback">
    <div className="forecast-player-heading"><strong>Rain forecast <small>mm/h</small></strong>
      <button type="button" aria-label="Close forecast" onClick={onClose}><X size={18} /></button>
    </div>
    <div className="forecast-player-time">{active ? <time dateTime={active}>{time(active)}</time> : 'Upcoming hourly rain'}</div>
    <div className="citizen-map-radar-playback">
      <button type="button" aria-label={state?.playing ? 'Pause forecast' : 'Play forecast'} disabled={!available || times.length < 2}
        onClick={() => onPlaying(!state?.playing)}>{state?.playing ? <Pause size={18} /> : <Play size={18} />}</button>
      <div className="citizen-map-radar-timeline">
        <div className="citizen-map-radar-endpoints" aria-hidden="true"><span>{time(times[0])}</span><span>{time(times.at(-1))}</span></div>
        <input type="range" min={0} max={Math.max(0, times.length - 1)} value={state?.index ?? 0} disabled={!available}
          aria-label="Forecast hour" aria-valuetext={time(active)} onChange={event => onHour(Number(event.target.value))}
          style={{ '--radar-progress': `${100 * (state?.index ?? 0) / Math.max(1, times.length - 1)}%` } as CSSProperties} />
      </div>
    </div>
    {state?.status === 'error' ? <div className="forecast-player-error"><p role="alert">{state.error || 'Rain forecast is unavailable.'}</p><button type="button" onClick={onRetry}>Retry forecast</button></div>
      : !available ? <p role="status">Loading rain forecast…</p>
      : <p role="status">{state.loadingTiles ? 'Loading this hour…' : state.reading ? state.reading.value === null ? 'Rainfall unavailable at this point.' : `${state.reading.value.toFixed(2)} mm/h · hour ending ${time(active)}` : 'Tap the map for rainfall at a point.'}</p>}
    {state?.stale && <p className="forecast-player-stale">Forecast source is out of date. Check its update time.</p>}
    {state?.legend && <div className="forecast-player-legend" aria-label="Rainfall rate legend">{state.legend.map(item => <span key={item.value}><i style={{ backgroundColor: item.color }} />{item.value}</span>)}<span>mm/h</span></div>}
    <small className="forecast-player-source"><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo / ECMWF</a> · Model forecast</small>
    {state?.updatedAt && <small className="forecast-player-source">Updated {time(state.updatedAt)} · Run {time(state.runAt)}</small>}
  </section>;
}
