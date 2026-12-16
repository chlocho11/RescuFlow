// Logic and data helpers for manual Weather Refresh.
import {
  selangorWarnings,
  type SelangorWarning,
} from "../../../../supabase/functions/weather-refresh/petaling-warnings";
// Handles manual Weather Event for this feature.
export const manualWeatherEvent = "rescuflow:manual-weather";
type ManualWarningRow = {
  warnings_fetched_at: string;
  selangor_warnings: SelangorWarning[];
  previous_selangor_warnings: SelangorWarning[];
};
type Snapshot = {
  payload?: ManualWarningRow[];
  busy: boolean;
  error?: string;
  checkedAt?: number;
};
let snapshot: Snapshot = { busy: false },
  inFlight: Promise<void> | undefined,
  lastAttempt = -Infinity;
// Handles manual Weather Snapshot for this feature.
export const manualWeatherSnapshot = () => snapshot;
// Handles publish for this feature.
const publish = (next: Snapshot) => {
  snapshot = next;
  window.dispatchEvent(new Event(manualWeatherEvent));
};
// Only an explicit user refresh reaches the public provider. Scheduled cache/push state is untouched.
// Handles refresh Manual Weather for this feature.
export function refreshManualWeather(now = Date.now()): Promise<void> {
  if (inFlight) return inFlight;
  if (now - lastAttempt < 60000) return Promise.resolve();
  lastAttempt = now;
  publish({ ...snapshot, busy: true, error: undefined });
  inFlight = (async () => {
    try {
      const response = await fetch(
        "https://api.data.gov.my/weather/warning/?limit=100",
        { cache: "no-store", signal: AbortSignal.timeout(8000) },
      );
      if (!response.ok) throw Error("Unavailable");
      const body = await response.text();
      if (body.length > 1000000) throw Error("Oversized feed");
      const entries = selangorWarnings(JSON.parse(body), now);
      // Retained records are history only: absence from a fresh provider feed must
      // never reactivate a withdrawn/expired warning or refresh its validity.
      const previous = snapshot.payload?.[0];
      // Handles key for this feature.
      const key = (entry: SelangorWarning) =>
        JSON.stringify([
          entry.title.trim().toLowerCase(),
          entry.detail.trim().toLowerCase(),
          entry.issuedAt,
          entry.validFrom,
          entry.validTo,
        ]);
      const currentKeys = new Set(entries.map(key));
      const history = new Map<string, SelangorWarning>();
      for (const entry of [
        ...(previous?.selangor_warnings ?? []),
        ...(previous?.previous_selangor_warnings ?? []),
      ]) {
        if (!currentKeys.has(key(entry))) history.set(key(entry), entry);
      }
      const previousEntries = [...history.values()]
        .sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt))
        .slice(0, 10);
      publish({
        busy: false,
        checkedAt: now,
        payload: [
          {
            warnings_fetched_at: new Date(now).toISOString(),
            selangor_warnings: entries,
            previous_selangor_warnings: previousEntries,
          },
        ],
      });
    } catch {
      publish({
        ...snapshot,
        busy: false,
        error:
          "Latest official weather check failed. Showing the last available update.",
      });
    } finally {
      inFlight = undefined;
    }
  })();
  return inFlight;
}
