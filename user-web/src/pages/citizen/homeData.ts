// Logic and data helpers for home Data.
import { homeAreas, type HomeArea } from "./homeAreas";
export { homeAreas, resolveHomeArea } from "./homeAreas";
export type { HomeArea } from "./homeAreas";

// Page-facing contract for awareness and owned requests.
type Provenance = {
  source: string;
  observedAt: string | null;
  fetchedAt: string | null;
  timeLabel?: string;
};
export type HomeAwareness =
  | { status: "unavailable" }
  | {
      status: "ready" | "stale";
      advisory:
        | (Provenance & { title: string; detail: string; alertId: string })
        | null;
      rainfall:
        | (Provenance & { label: string; detail: string; alertId?: string })
        | null;
    };
export type HomeRequest =
  | { status: "unavailable" | "empty" }
  | {
      status: "ready";
      id: string;
      reference: string;
      label: string;
      submittedAt: string;
    };
type WeatherWarning = {
  title: string;
  detail: string;
  issuedAt: string;
  validFrom: string;
  validTo: string;
};
type WeatherWarnings =
  | { status: "unavailable" }
  | { status: "ready" | "stale"; fetchedAt: string; entries: WeatherWarning[] };
export type HomePublicContent = {
  sample?: boolean;
  forecast?: {
    entries: { time: string; condition: string }[];
    source: string;
    timeLabel: string;
    fetchedAt?: string;
  };
  weatherWarnings?: WeatherWarnings;
  river?: { value: string; detail: string; timeLabel: string; to: string };
  nearbyWarnings?: { title: string; detail: string; to: string }[];
  shelters?: { title: string; detail: string; to: string }[];
};
export type HomeSnapshot = {
  awareness: HomeAwareness;
  request: HomeRequest;
  content?: HomePublicContent;
};
export interface HomeDataSource {
  // A future adapter must enforce authenticated ownership, not trust the client
  // UID as permission. Account/area changes must cancel outstanding reads.
  load(input: {
    area: HomeArea;
    uid: string | null;
    signal: AbortSignal;
  }): Promise<HomeSnapshot>;
}
const forecastDate = new Intl.DateTimeFormat("en-MY", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kuala_Lumpur",
});

// Handles home Data Source for this feature.
export const homeDataSource: HomeDataSource = {
  async load({ area, signal }) {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const apiKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (import.meta.env.DEV && !url && !apiKey) {
      const { getHomePreview } =
        await import("../../../../dev-mocks/awareness");
      return getHomePreview(area);
    }
    const snapshot: HomeSnapshot = {
      awareness: { status: "unavailable" },
      request: { status: "unavailable" },
    };
    if (!url || !apiKey) return snapshot;
    const content: HomePublicContent = {
      weatherWarnings: { status: "unavailable" },
    };
    snapshot.content = content;
    try {
      const response = await fetch(
        `${url}/rest/v1/weather_forecasts?district_id=eq.Ds057&select=forecast:forecast_data,fetched_at:forecast_fetched_at,warnings:warning_data,selangor_warnings:selangor_warning_data,warnings_fetched_at`,
        {
          headers: { apikey: apiKey },
          signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
        },
      );
      if (!response.ok) return snapshot;
      const [record] = (await response.json()) as {
        fetched_at: string;
        forecast: { date: string; condition: string }[];
        warnings: WeatherWarning[];
        selangor_warnings?: (WeatherWarning & { districts: string[] })[] | null;
        warnings_fetched_at: string | null;
      }[];
      const now = Date.now();
      const district = homeAreas[area].district;
      const isKualaLumpur = area === "Kuala Lumpur";
      const entries =
        !isKualaLumpur && Array.isArray(record?.selangor_warnings)
          ? record.selangor_warnings.filter((warning) =>
              warning.districts.includes(district),
            )
          : district === "Petaling"
            ? record?.warnings
            : undefined;
      const warningsFetchedAt = record?.warnings_fetched_at;
      if (
        warningsFetchedAt &&
        Number.isFinite(Date.parse(warningsFetchedAt)) &&
        Array.isArray(entries)
      ) {
        content.weatherWarnings = {
          status:
            now - Date.parse(warningsFetchedAt) >= 30 * 60_000
              ? "stale"
              : "ready",
          fetchedAt: warningsFetchedAt,
          entries: entries.filter(
            (warning) =>
              Date.parse(warning.issuedAt) <= now &&
              Date.parse(warning.validFrom) <= now &&
              now < Date.parse(warning.validTo),
          ),
        };
      }
      if (
        district !== "Petaling" ||
        !record?.forecast.length ||
        !Number.isFinite(Date.parse(record.fetched_at))
      )
        return snapshot;
      const stale = now - Date.parse(record.fetched_at) >= 30 * 60_000;
      content.forecast = {
        entries: record.forecast.map(({ date, condition }) => ({
          time: forecastDate.format(new Date(date)),
          condition,
        })),
        source: "MET Malaysia via data.gov.my",
        timeLabel: stale ? "Petaling district · Stale" : "Petaling district",
        fetchedAt: record.fetched_at,
      };
    } catch {
      signal.throwIfAborted();
    }
    return snapshot;
  },
};
