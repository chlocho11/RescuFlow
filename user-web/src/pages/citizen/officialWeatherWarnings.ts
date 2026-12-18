// Logic and data helpers for official Weather Warnings.
import { warningAreas } from "../../../../supabase/functions/weather-refresh/petaling-warnings";
import { homeAreas, type HomeArea } from "./homeAreas";

// Handles official Warning Fresh Ms for this feature.
export const officialWarningFreshMs = 30 * 60_000;
export type OfficialWeatherWarning = {
  id: string;
  title: string;
  detail: string;
  issuedAt: string;
  validFrom: string;
  validTo: string;
};
export type OfficialWarningFeed = {
  status: "ready" | "stale" | "unavailable";
  fetchedAt?: string;
  entries: OfficialWeatherWarning[];
  previousEntries?: OfficialWeatherWarning[];
  refreshing?: boolean;
  refreshError?: string;
};

// Handles timestamp for this feature.

function timestamp(value: unknown): string {
  if (typeof value !== "string") throw new Error("Missing warning timestamp");
  const match = value.match(
    /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/,
  );
  if (!match || !Number.isFinite(Date.parse(value)))
    throw new Error("Invalid warning timestamp");
  const local = new Date(`${match[1]}Z`);
  if (
    !Number.isFinite(local.getTime()) ||
    local.toISOString().slice(0, 19) !== match[1]
  )
    throw new Error("Invalid warning date");
  return new Date(value).toISOString();
}
// Handles text for this feature.
const text = (value: string) => value.trim().replace(/\s+/g, " ");
// Handles unavailable for this feature.
const unavailable = (): OfficialWarningFeed => ({
  status: "unavailable",
  entries: [],
});

// Handles select Official Weather Warnings for this feature.
export function selectOfficialWeatherWarnings(
  payload: unknown,
  area: HomeArea,
  now: number,
): OfficialWarningFeed {
  try {
    if (
      !Number.isFinite(now) ||
      !Array.isArray(payload) ||
      payload.length !== 1 ||
      !payload[0] ||
      typeof payload[0] !== "object"
    )
      return unavailable();
    const row = payload[0] as Record<string, unknown>;
    const fetchedAt = timestamp(row.warnings_fetched_at);
    if (Date.parse(fetchedAt) > now) return unavailable();
    const stale = now - Date.parse(fetchedAt) >= officialWarningFreshMs;
    const district = homeAreas[area].district;
    const entries = Array.isArray(row.selangor_warnings)
      ? row.selangor_warnings
      : district === "Petaling" && Array.isArray(row.warnings)
        ? row.warnings
        : null;
    if (!entries) return unavailable();
    const unique = new Map<string, OfficialWeatherWarning>(),
      previous = new Map<string, OfficialWeatherWarning>();
    const history = Array.isArray(row.previous_selangor_warnings)
      ? row.previous_selangor_warnings
      : [];
    for (const { entry, historical } of [
      ...entries.map((entry) => ({ entry, historical: false })),
      ...history.map((entry) => ({ entry, historical: true })),
    ]) {
      if (
        !entry ||
        typeof entry !== "object" ||
        typeof entry.title !== "string" ||
        !entry.title.trim() ||
        typeof entry.detail !== "string" ||
        !entry.detail.trim()
      )
        throw new Error("Invalid warning cache");
      const issuedAt = timestamp(entry.issuedAt),
        validFrom = timestamp(entry.validFrom),
        validTo = timestamp(entry.validTo);
      if (Date.parse(validFrom) >= Date.parse(validTo))
        throw new Error("Invalid warning validity");
      if (
        Date.parse(issuedAt) > now ||
        Date.parse(issuedAt) > Date.parse(fetchedAt) ||
        Date.parse(validFrom) > now
      )
        continue;
      if (
        !/^(?:Thunderstorms? Warning|Continuous Rain Warning)\b/i.test(
          text(entry.title),
        )
      )
        continue;
      // Re-evaluate the explicit provider text: older cached arrays can have empty district lists.
      if (
        !warningAreas(entry.detail).some(
          (candidate) =>
            candidate === district ||
            (area === "Kuala Lumpur" && candidate === "Kuala Lumpur"),
        )
      )
        continue;
      const title = text(entry.title),
        detail = text(entry.detail);
      const id = `met:${JSON.stringify([title.toLowerCase(), detail.toLowerCase(), issuedAt, validFrom, validTo])}`;
      const target =
        historical || stale || Date.parse(validTo) <= now ? previous : unique;
      if (!target.has(id))
        target.set(id, { id, title, detail, issuedAt, validFrom, validTo });
    }
    return {
      status: stale ? "stale" : "ready",
      fetchedAt,
      entries: [...unique.values()].sort(
        (a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt),
      ),
      previousEntries: [...previous.values()]
        .filter((entry) => !unique.has(entry.id))
        .sort((a, b) => Date.parse(b.validTo) - Date.parse(a.validTo))
        .slice(0, 10),
    };
  } catch {
    return unavailable();
  }
}

// Handles current Official Weather Warnings for this feature.
export function currentOfficialWeatherWarnings(
  feed: OfficialWarningFeed,
  now: number,
): OfficialWarningFeed {
  if (feed.status !== "ready" || !feed.fetchedAt) return feed;
  if (Date.parse(feed.fetchedAt) > now) return unavailable();
  if (now - Date.parse(feed.fetchedAt) >= officialWarningFreshMs)
    return {
      ...feed,
      status: "stale",
      entries: [],
      previousEntries: [...feed.entries, ...(feed.previousEntries ?? [])].slice(
        0,
        10,
      ),
    };
  return {
    ...feed,
    previousEntries: [
      ...feed.entries.filter((item) => Date.parse(item.validTo) <= now),
      ...(feed.previousEntries ?? []),
    ].slice(0, 10),
    entries: feed.entries.filter(
      (item) =>
        Date.parse(item.validFrom) <= now && now < Date.parse(item.validTo),
    ),
  };
}

// Handles load Official Weather Warnings for this feature.
export async function loadOfficialWeatherWarnings(
  area: HomeArea,
  signal: AbortSignal,
  now = Date.now(),
): Promise<OfficialWarningFeed> {
  return selectOfficialWeatherWarnings(
    await loadOfficialWarningCache(signal),
    area,
    now,
  );
}

// Handles load Official Warning Cache for this feature.
export async function loadOfficialWarningCache(
  signal: AbortSignal,
): Promise<unknown> {
  const base = import.meta.env.VITE_SUPABASE_URL?.trim(),
    key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!base || !key) return null;
  try {
    const options = {
      headers: { apikey: key },
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    };
    const url = `${base}/rest/v1/weather_forecasts?district_id=eq.Ds057&limit=1&select=warnings_fetched_at,selangor_warnings:selangor_warning_data,warnings:warning_data`;
    const response = await fetch(url, options);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}
