// UI component for Location Forecast.
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Droplet,
} from "lucide-react";
import { type CSSProperties, useId, useState } from "react";
import type { HomeArea } from "./homeAreas";
import { useLocationForecast } from "./useLocationForecast";
import { UpdatedAt } from "../../components/data/UpdatedAt";

const zone = "Asia/Kuala_Lumpur";
const hourFormat = new Intl.DateTimeFormat("en-MY", {
  timeZone: zone,
  hour: "numeric",
  hour12: true,
});
const dayFormat = new Intl.DateTimeFormat("en-MY", {
  timeZone: zone,
  weekday: "short",
  day: "numeric",
  month: "short",
});
const weekday = new Intl.DateTimeFormat("en-MY", {
  timeZone: zone,
  weekday: "short",
});
const shortDate = new Intl.DateTimeFormat("en-MY", {
  timeZone: zone,
  day: "numeric",
  month: "short",
});
const columnWidth = 78;
// Handles celsius for this feature.
const celsius = (value: number) => `${Math.round(value)}°C`;
const rainAmount = new Intl.NumberFormat("en-MY", { maximumFractionDigits: 2 });

// Handles weather for this feature.

function weather(code: number) {
  if (code === 0) return { label: "Clear", icon: "sun" };
  if (code === 1 || code === 2)
    return {
      label: code === 1 ? "Mainly clear" : "Partly cloudy",
      icon: "partly-cloudy-day",
    };
  if (code === 3) return { label: "Overcast", icon: "cloud" };
  if (code === 45 || code === 48) return { label: "Fog", icon: "fog" };
  if ([51, 53, 55, 56, 57].includes(code))
    return { label: "Drizzle", icon: "light-rain" };
  if ([65, 67, 82].includes(code))
    return {
      label:
        code === 82
          ? "Heavy rain showers"
          : code === 67
            ? "Heavy freezing rain"
            : "Heavy rain",
      icon: "heavy-rain",
    };
  if ([61, 63, 66].includes(code))
    return { label: code === 66 ? "Freezing rain" : "Rain", icon: "rain" };
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return { label: "Snow", icon: "snow" };
  if ([80, 81].includes(code)) return { label: "Rain showers", icon: "rain" };
  if ([95, 96, 97, 99].includes(code))
    return { label: "Thunderstorm", icon: "storm" };
  return { label: "Condition unavailable", icon: null };
}

// Handles Forecast Icon for this feature.

function ForecastIcon({
  condition,
  size,
  decorative = false,
}: {
  condition: ReturnType<typeof weather>;
  size: number;
  decorative?: boolean;
}) {
  return condition.icon ? (
    <img
      src={`${import.meta.env.BASE_URL}weather-icons/${condition.icon}.png`}
      alt={decorative ? "" : condition.label}
      width={size}
      height={size}
    />
  ) : (
    <CircleHelp
      size={size}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : condition.label}
      aria-hidden={decorative || undefined}
    />
  );
}

// Handles Location Forecast for this feature.
export function LocationForecast({ area }: { area: HomeArea }) {
  const forecast = useLocationForecast(area);
  return <LocationForecastPanel area={area} forecast={forecast} />;
}

// Handles Location Forecast Panel for this feature.
export function LocationForecastPanel({
  area,
  forecast,
}: {
  area: HomeArea;
  forecast: ReturnType<typeof useLocationForecast>;
}) {
  const { data, failed, loading, retry } = forecast;
  const [allDays, setAllDays] = useState(false);
  const gradientId = useId();
  const points =
    data?.hours.map((hour, index) => ({
      x: (index + 0.5) * columnWidth,
      y: 50 - hour.probability * 0.44,
    })) ?? [];

  const line = points.map(({ x, y }) => `${x},${y}`).join(" ");
  return (
    <>
      <section
        className="home-rainfall-panel home-live-forecast"
        aria-labelledby="home-rainfall-title"
        aria-busy={loading}
      >
        <h2 id="home-rainfall-title">Rainfall forecast</h2>
        <p>
          Next {data?.hours.length ?? 24} hours · {area}
        </p>
        {data ? (
          <>
            <div
              className="home-hourly-scroll"
              role="region"
              aria-label="Scrollable hourly weather and rain forecast"
              tabIndex={0}
            >
              <div
                className="home-hourly-track"
                style={
                  { "--forecast-column": `${columnWidth}px` } as CSSProperties
                }
              >
                <ol className="home-hourly-tiles" aria-label="Hourly forecast">
                  {data.hours.map((hour) => {
                    const condition = weather(hour.code);
                    return (
                      <li key={hour.at}>
                        <time
                          dateTime={hour.at}
                          title={dayFormat.format(new Date(hour.at))}
                        >
                          {hourFormat.format(new Date(hour.at))}
                        </time>
                        <ForecastIcon condition={condition} size={24} />
                        <strong>{celsius(hour.temperature)}</strong>
                        <small
                          aria-label={`${rainAmount.format(hour.rain + hour.showers)} millimetres of forecast rain`}
                        >
                          {rainAmount.format(hour.rain + hour.showers)} mm
                        </small>
                      </li>
                    );
                  })}
                </ol>
                <div className="home-rain-chart">
                  <h3>Chance of rain</h3>
                  <svg
                    width="100%"
                    height="56"
                    viewBox={`0 0 ${columnWidth * Math.max(1, points.length)} 56`}
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient
                        id={gradientId}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop stopColor="currentColor" stopOpacity=".28" />
                        <stop
                          offset="1"
                          stopColor="currentColor"
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>
                    {points.length > 1 && (
                      <polygon
                        points={`${points[0].x},56 ${line} ${points[points.length - 1].x},56`}
                        fill={`url(#${gradientId})`}
                      />
                    )}
                    {points.length > 0 && (
                      <circle
                        cx={points[0].x}
                        cy={points[0].y}
                        r="6"
                        fill="currentColor"
                        opacity=".2"
                      />
                    )}
                    <polyline
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      points={line}
                    />
                    {points.map(({ x, y }) => (
                      <circle
                        key={x}
                        cx={x}
                        cy={y}
                        r="3.5"
                        fill="currentColor"
                      />
                    ))}
                  </svg>
                  <ol aria-label="Chance of rain by hour">
                    {data.hours.map((hour) => (
                      <li
                        key={hour.at}
                        aria-label={`${dayFormat.format(new Date(hour.at))}, ${hourFormat.format(new Date(hour.at))}: ${hour.probability}% chance, ${hour.rain} mm rain and ${hour.showers} mm showers`}
                        title={`${hour.rain} mm rain · ${hour.showers} mm showers`}
                      >
                        <Droplet size={13} aria-hidden="true" />
                        {hour.probability}%
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
            <div className="home-weather-source">
              {data.stale && (
                <small role="status">
                  Showing the last available forecast. It may be out of date.
                </small>
              )}
              {failed && (
                <small role="status">
                  Forecast refresh failed. Showing retained data.
                </small>
              )}
              {data.stale && (
                <button type="button" onClick={retry} disabled={loading}>
                  Try forecast again
                </button>
              )}
              <UpdatedAt value={data.fetchedAt} forecastCredit />
              
            </div>
          </>
        ) : (
          <div role="status">
            <p>
              {loading
                ? "Loading forecast…"
                : "Forecast unavailable for this location."}
            </p>
            {failed && (
              <button type="button" onClick={retry} disabled={loading}>
                Try forecast again
              </button>
            )}
          </div>
        )}
      </section>
      {data && (
        <details
          className="home-daily-forecast"
          onToggle={(event) => {
            if (!event.currentTarget.open) setAllDays(false);
          }}
        >
          <summary className="home-river-observation">
            <CalendarDays size={22} aria-hidden="true" />
            <span>
              <strong>7-day forecast</strong>
              <small>
                {data.days.length === 7
                  ? "Daily outlook and temperatures"
                  : `${data.days.length} days available`}
              </small>
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </summary>
          <ul aria-label="Daily forecast">
            {data.days.slice(0, allDays ? undefined : 4).map((day) => {
              const condition = weather(day.code);
              return (
                <li key={day.date}>
                  <time dateTime={day.date}>
                    <strong>{weekday.format(new Date(day.date))}</strong>{" "}
                    {shortDate.format(new Date(day.date))}
                  </time>
                  <span className="daily-condition">
                    <ForecastIcon condition={condition} size={26} decorative />
                    {condition.label}
                  </span>
                  <span className="daily-temperature">
                    <small>Max</small>
                    <strong>{celsius(day.high)}</strong>
                  </span>
                  <span className="daily-temperature">
                    <small>Min</small>
                    <strong>{celsius(day.low)}</strong>
                  </span>
                </li>
              );
            })}
          </ul>
          {data.days.length > 4 && (
            <button
              className="daily-more"
              type="button"
              aria-expanded={allDays}
              onClick={() => setAllDays(!allDays)}
            >
              {allDays ? "Show less" : "Show more"}{" "}
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          )}
        </details>
      )}
    </>
  );
}
