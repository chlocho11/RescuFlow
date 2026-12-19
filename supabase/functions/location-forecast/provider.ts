import { homeAreas, type HomeArea } from "../_shared/homeAreas.ts";

import { forecastFailure } from "./diagnostics.mjs";

const timezone = "Asia/Kuala_Lumpur";
const hourMs = 60 * 60 * 1000;
type Series = { time: string[] } & Record<string, number[] | string[]>;
export const currentFields = "weather_code,is_day,rain,showers";
export type CurrentWeather = { time: string; weather_code: number; is_day: number; rain: number; showers: number };
type ForecastPayload = { current?: CurrentWeather; timezone: string; utc_offset_seconds: number; hourly: Series; daily: Series };

function seriesValues(series: Series, field: string) {
  const values = series[field];
  if (!Array.isArray(values) || values.length !== series.time.length || !values.every(Number.isFinite)) {
    throw new Error("Incomplete Open-Meteo forecast");
  }
  return values as number[];
}

export async function fetchLocationForecast(area: HomeArea) {
  const { lat, lng } = homeAreas[area];
  const params = new URLSearchParams({
    latitude: String(lat), longitude: String(lng), timezone,
    current: currentFields, forecast_hours: "25", forecast_days: "7",
    hourly: "temperature_2m,weather_code,precipitation_probability,rain,showers",
    daily: "temperature_2m_min,temperature_2m_max,weather_code",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw forecastFailure("provider_http", response.status);
  const { timezone: zone, utc_offset_seconds: offset, hourly, daily, current } = await response.json() as ForecastPayload;
  if (zone !== timezone || offset !== 28800 || !Array.isArray(hourly?.time) || daily?.time?.length !== 7) {
    throw new Error("Unexpected Open-Meteo forecast coverage");
  }

  const fetchedAt = Date.now();
  const temperatures = seriesValues(hourly, "temperature_2m");
  const hourlyCodes = seriesValues(hourly, "weather_code");
  const probabilities = seriesValues(hourly, "precipitation_probability");
  const rain = seriesValues(hourly, "rain");
  const showers = seriesValues(hourly, "showers");
  const hours = hourly.time.map((local, index) => ({
    at: `${local}+08:00`, temperature: temperatures[index], code: hourlyCodes[index],
    probability: probabilities[index], rain: rain[index], showers: showers[index],
  }));
  if (hours.length !== 25 || hours.filter(hour => Date.parse(hour.at) > fetchedAt).length < 24 || hours.some((hour, index) =>
    !Number.isFinite(Date.parse(hour.at)) ||
    hour.probability < 0 || hour.probability > 100 || hour.rain < 0 || hour.showers < 0 ||
    (index > 0 && Date.parse(hour.at) - Date.parse(hours[index - 1].at) !== hourMs))) {
    throw new Error("Missing upcoming forecast hours");
  }
  const lows = seriesValues(daily, "temperature_2m_min");
  const highs = seriesValues(daily, "temperature_2m_max");
  const dailyCodes = seriesValues(daily, "weather_code");
  const days = daily.time.map((date, index) => ({
    date, low: lows[index], high: highs[index], code: dailyCodes[index],
  }));
  if (days.some((day, index) => !/^\d{4}-\d{2}-\d{2}$/.test(day.date) ||
    !Number.isFinite(Date.parse(day.date)) || day.low > day.high ||
    (index > 0 && Date.parse(day.date) - Date.parse(days[index - 1].date) !== 24 * hourMs))) {
    throw new Error("Invalid daily forecast");
  }
  return { area, hours, days, fetchedAt, current: current ?? null };
}

export type StoredForecast = Omit<Awaited<ReturnType<typeof fetchLocationForecast>>, "current"> & { current?: CurrentWeather | null };
export type LocationForecastResponse = StoredForecast & { stale: boolean };
