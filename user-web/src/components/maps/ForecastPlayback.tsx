// UI component for Forecast Playback.
import { RefreshCw } from "lucide-react";
import type { CSSProperties } from "react";
import type { RainForecastState } from "./rainForecast";
import { UpdatedAt } from "../data/UpdatedAt";
import { animateMapReload } from "./animateMapReload";

const stamp = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
// Handles time for this feature.
function time(value: string | undefined) {
  return value && Number.isFinite(Date.parse(value))
    ? `${stamp.format(new Date(value))} MYT`
    : "";
}

// Handles Forecast Playback for this feature.
export function ForecastPlayback({
  state,
  onHour,
  onRetry,
}: {
  state: RainForecastState | null;
  onHour(index: number): void;
  onRetry(): void;
}) {
  const times = state?.times ?? [];
  const active = times[state?.index ?? 0];
  const available = state?.status === "ready" && times.length > 0;
  return (
    <section
      className="citizen-map-forecast"
      aria-label="Rain forecast playback"
    >
      <div className="forecast-player-heading citizen-map-sheet-header">
        <h2>
          Rain forecast <small>mm/h</small>
        </h2>
        <button
          type="button"
          aria-label="Reload forecast"
          onClick={(event) => {
            animateMapReload(event.currentTarget);
            onRetry();
          }}
        >
          <RefreshCw size={18} />
        </button>
      </div>
      <div className="forecast-player-time">
        {active ? (
          <time dateTime={active}>{time(active)}</time>
        ) : (
          "Upcoming hourly rain"
        )}
      </div>
      <div className="citizen-map-radar-playback">
        <div className="citizen-map-radar-timeline">
          <div className="citizen-map-radar-endpoints" aria-hidden="true">
            <span>{time(times[0])}</span>
            <span>{time(times.at(-1))}</span>
          </div>
          <div className="forecast-hour-track">
            <div className="forecast-hour-dots" aria-hidden="true">
              {times.map((t) => (
                <i key={t} />
              ))}
            </div>
            <input
              type="range"
              step={1}
              min={0}
              max={Math.max(0, times.length - 1)}
              value={state?.index ?? 0}
              disabled={!available}
              aria-label="Forecast hour"
              aria-valuetext={time(active)}
              onChange={(event) => onHour(Number(event.target.value))}
              style={
                {
                  "--radar-progress": `${(100 * (state?.index ?? 0)) / Math.max(1, times.length - 1)}%`,
                } as CSSProperties
              }
            />
          </div>
        </div>
      </div>
      {state?.status === "error" ? (
        <div className="forecast-player-error">
          <p role="alert">{state.error || "Rain forecast is unavailable."}</p>
          <button
            type="button"
            onClick={(event) => {
              animateMapReload(event.currentTarget);
              onRetry();
            }}
          >
            Retry forecast
          </button>
        </div>
      ) : !available ? (
        <p role="status">Loading rain forecast…</p>
      ) : (
        <p role="status">
          {state.loadingTiles
            ? "Loading this hour…"
            : state.reading
              ? state.reading.value === null
                ? "Rainfall unavailable at this point."
                : `${state.reading.value.toFixed(2)} mm/h · hour ending ${time(active)}`
              : null}
        </p>
      )}
      {state?.stale && (
        <p className="forecast-player-stale">
          Forecast is out of date. Check its update time.
        </p>
      )}
      {state?.legend && (
        <div
          className="forecast-player-legend"
          aria-label="Rainfall rate legend"
        >
          {state.legend.map((item) => (
            <span key={item.value}>
              <i style={{ backgroundColor: item.color }} />
              {item.value}
            </span>
          ))}
          <span>mm/h</span>
        </div>
      )}
      <UpdatedAt value={state?.updatedAt} forecastCredit />
    </section>
  );
}
