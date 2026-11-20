import type { StoredForecast } from "./provider.ts";

const hourMs = 60 * 60_000;
export const rainForecastFreshMs = 15 * 60_000;

export type RainAdvisory = {
  id: string;
  start: number;
  end: number;
  probability: number;
  issuedAt: number;
  active: boolean;
};

export function updateRainAdvisories(
  forecast: StoredForecast,
  previous: RainAdvisory[],
  now: number,
): RainAdvisory[] {
  if (now - forecast.fetchedAt >= rainForecastFreshMs) return previous;

  const periods: { start: number; end: number; probability: number }[] = [];
  for (const hour of forecast.hours) {
    const end = Date.parse(hour.at);
    if (end <= now || hour.probability < 80) continue;
    // Open-Meteo timestamps mark the end of each precipitation hour.
    const start = end - hourMs;
    const last = periods.at(-1);
    if (last?.end === start) {
      last.end = end;
      last.probability = Math.max(last.probability, hour.probability);
    } else {
      periods.push({ start, end, probability: hour.probability });
    }
  }

  const saved = previous.filter(item => item.end > now).map(item => ({ ...item, active: false }));
  for (const period of periods) {
    if (period.start >= now + 2 * hourMs) break;
    const overlapping = saved.filter(item => item.start < period.end && period.start < item.end);
    const existing = overlapping[0];
    if (existing) {
      existing.probability = Math.max(existing.active ? existing.probability : 0, period.probability);
      existing.active = true;
      existing.start = Math.min(period.start, ...overlapping.map(item => item.start));
      existing.end = Math.max(period.end, ...overlapping.map(item => item.end));
      for (const duplicate of overlapping.slice(1)) saved.splice(saved.indexOf(duplicate), 1);
    } else {
      saved.push({ ...period, id: String(period.start), issuedAt: now, active: true });
    }
  }
  return saved;
}
