import { CalendarDays, ChevronRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplet, Sun } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import type { HomeArea } from "./homeAreas";
import { loadLocationForecast } from "./openMeteoForecast";

const zone = "Asia/Kuala_Lumpur";
const hourFormat = new Intl.DateTimeFormat("en-MY", { timeZone: zone, hour: "numeric", hour12: true });
const dayFormat = new Intl.DateTimeFormat("en-MY", { timeZone: zone, weekday: "short", day: "numeric", month: "short" });
const fetchFormat = new Intl.DateTimeFormat("en-MY", { timeZone: zone, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const columnWidth = 78;
const celsius = (value: number) => `${Math.round(value)}°C`;
const rainAmount = new Intl.NumberFormat("en-MY", { maximumFractionDigits: 2 });

function weather(code: number) {
  if (code === 0) return { label: "Clear", Icon: Sun };
  if (code === 1 || code === 2) return { label: code === 1 ? "Mainly clear" : "Partly cloudy", Icon: CloudSun };
  if (code === 3) return { label: "Overcast", Icon: Cloud };
  if (code === 45 || code === 48) return { label: "Fog", Icon: CloudFog };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: "Drizzle", Icon: CloudDrizzle };
  if ([61, 63, 65, 66, 67].includes(code)) return { label: "Rain", Icon: CloudRain };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: "Snow", Icon: CloudSnow };
  if ([80, 81, 82].includes(code)) return { label: "Rain showers", Icon: CloudRain };
  if ([95, 96, 99].includes(code)) return { label: "Thunderstorm", Icon: CloudLightning };
  return { label: "Condition unavailable", Icon: Cloud };
}

type Forecast = Awaited<ReturnType<typeof loadLocationForecast>>;

export function LocationForecast({ area }: { area: HomeArea }) {
  const [forecast, setForecast] = useState<Forecast | "unavailable" | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void loadLocationForecast(area, controller.signal).then(value => {
      if (!controller.signal.aborted) setForecast(value);
    }).catch(() => {
      if (!controller.signal.aborted) setForecast("unavailable");
    });
    return () => controller.abort();
  }, [area, attempt]);

  const data = forecast === "unavailable" ? null : forecast;
  const points = data?.hours.map((hour, index) => ({
    x: (index + 0.5) * columnWidth, y: 50 - hour.probability * 0.44,
  })) ?? [];

  return <>
    <section className="home-rainfall-panel home-live-forecast" aria-labelledby="home-rainfall-title" aria-busy={forecast === null}>
      <h2 id="home-rainfall-title">Rainfall forecast</h2>
      <p>Next {data?.hours.length ?? 24} hours · {area}</p>
      {data ? <>
        <div className="home-hourly-scroll" role="region" aria-label="Scrollable hourly weather and rain forecast" tabIndex={0}>
          <div className="home-hourly-track" style={{ "--forecast-column": `${columnWidth}px` } as CSSProperties}>
            <ol className="home-hourly-tiles" aria-label="Hourly forecast">
              {data.hours.map(hour => {
                const { Icon, label } = weather(hour.code);
                return <li key={hour.at}>
                  <time dateTime={hour.at} title={dayFormat.format(new Date(hour.at))}>{hourFormat.format(new Date(hour.at))}</time>
                  <Icon size={24} role="img" aria-label={label} />
                  <strong>{celsius(hour.temperature)}</strong>
                  <small aria-label={`${rainAmount.format(hour.rain + hour.showers)} millimetres of forecast rain`}>
                    {rainAmount.format(hour.rain + hour.showers)} mm
                  </small>
                </li>;
              })}
            </ol>
            <div className="home-rain-chart">
              <h3>Chance of rain</h3>
              <svg width="100%" height="56" viewBox={`0 0 ${columnWidth * points.length} 56`} aria-hidden="true">
                <polyline fill="none" stroke="currentColor" strokeWidth="2" points={points.map(({ x, y }) => `${x},${y}`).join(" ")} />
                {points.map(({ x, y }) => <circle key={x} cx={x} cy={y} r="3.5" fill="currentColor" />)}
              </svg>
              <ol aria-label="Chance of rain by hour">
                {data.hours.map(hour => <li key={hour.at}
                  aria-label={`${dayFormat.format(new Date(hour.at))}, ${hourFormat.format(new Date(hour.at))}: ${hour.probability}% chance, ${hour.rain} mm rain and ${hour.showers} mm showers`}
                  title={`${hour.rain} mm rain · ${hour.showers} mm showers`}>
                  <Droplet size={13} aria-hidden="true" />{hour.probability}%
                </li>)}
              </ol>
            </div>
          </div>
        </div>
        <div className="home-weather-source">
          {data.stale && <small>Showing the last available forecast. It may be out of date.</small>}
          <small><a href="https://open-meteo.com/">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · Temperatures rounded</small>
          <small>Fetched <time dateTime={new Date(data.fetchedAt).toISOString()}>{fetchFormat.format(data.fetchedAt)} MYT</time></small>
        </div>
      </> : <div role="status">
        <p>{forecast === null ? "Loading forecast…" : "Forecast unavailable for this location."}</p>
        {forecast === "unavailable" && <button type="button" onClick={() => {
          setForecast(null);
          setAttempt(value => value + 1);
        }}>Try forecast again</button>}
      </div>}
    </section>
    {data && <details className="home-daily-forecast">
      <summary className="home-river-observation">
        <CalendarDays size={22} aria-hidden="true" />
        <span><strong>7-day forecast</strong><small>{data.days.length === 7 ? "Daily outlook and temperatures" : `${data.days.length} days available`}</small></span>
        <ChevronRight size={16} aria-hidden="true" />
      </summary>
      <ul aria-label="Daily forecast">
        {data.days.map(day => {
          const { Icon, label } = weather(day.code);
          return <li key={day.date}>
            <time dateTime={day.date}>{dayFormat.format(new Date(day.date))}</time>
            <span><Icon size={18} aria-hidden="true" />{label}</span>
            <span aria-label={`Low ${celsius(day.low)}, high ${celsius(day.high)}`}>{celsius(day.low)}–{celsius(day.high)}</span>
          </li>;
        })}
      </ul>
    </details>}
  </>;
}
