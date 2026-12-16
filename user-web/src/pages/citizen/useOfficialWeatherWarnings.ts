// Logic and data helpers for use Official Weather Warnings.
import { useEffect, useState } from "react";
import {
  currentOfficialWeatherWarnings,
  loadOfficialWeatherWarnings,
  officialWarningFreshMs,
  type OfficialWarningFeed,
} from "./officialWeatherWarnings";
import {
  manualWeatherEvent,
  manualWeatherSnapshot,
  refreshManualWeather,
} from "./manualWeatherRefresh";
import { selectOfficialWeatherWarnings } from "./officialWeatherWarnings";
import type { HomeArea } from "./homeAreas";

// Handles use Official Weather Warnings for this feature.
export function useOfficialWeatherWarnings(area?: HomeArea) {
  const [result, setResult] = useState<{
    area: HomeArea;
    feed: OfficialWarningFeed;
  }>();
  const [clock, setClock] = useState(Date.now);
  const [manual, setManual] = useState(manualWeatherSnapshot);
  useEffect(() => {
    // Handles update for this feature.
    const update = () => {
      setManual(manualWeatherSnapshot());
      setClock(Date.now());
    };
    window.addEventListener(manualWeatherEvent, update);
    return () => window.removeEventListener(manualWeatherEvent, update);
  }, []);
  useEffect(() => {
    if (!area) return;
    const selected = area,
      controller = new AbortController();
    let loading = false;
    // Handles load for this feature.
    async function load() {
      if (loading || controller.signal.aborted) return;
      loading = true;
      try {
        const feed = await loadOfficialWeatherWarnings(
          selected,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setResult((previous) =>
            feed.status === "unavailable" && previous?.area === selected
              ? previous
              : { area: selected, feed },
          );
          setClock(Date.now());
        }
      } finally {
        loading = false;
      }
    }
    void load();
    const poll = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 60000);
    // Handles resume for this feature.
    const resume = () => {
      setClock(Date.now());
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [area]);
  const manualFeed =
    area && manual.payload
      ? selectOfficialWeatherWarnings(manual.payload, area, clock)
      : undefined;
  const cachedFeed =
    area && result?.area === area
      ? currentOfficialWeatherWarnings(result.feed, clock)
      : undefined;
  const manualWins =
    manualFeed &&
    (!cachedFeed?.fetchedAt ||
      Date.parse(manualFeed.fetchedAt ?? "") >=
        Date.parse(cachedFeed.fetchedAt));
  const activeIds = new Set(manualFeed?.entries.map((entry) => entry.id));
  const history = new Map(
    [
      ...(cachedFeed?.entries ?? []),
      ...(cachedFeed?.previousEntries ?? []),
      ...(manualFeed?.previousEntries ?? []),
    ]
      .filter((entry) => !activeIds.has(entry.id))
      .map((entry) => [entry.id, entry]),
  );
  const feed = manualWins
    ? {
        ...manualFeed,
        previousEntries: [...history.values()]
          .sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt))
          .slice(0, 10),
      }
    : cachedFeed;
  const fetchedAt = feed?.fetchedAt;
  const expiries = feed?.entries.map((item) => item.validTo).join(",") ?? "";
  // Re-check expiry and cache age even when no newer response arrives.
  useEffect(() => {
    if (!area) return;
    const now = Date.now();
    const boundaries = [
      now + 60000,
      ...(fetchedAt ? [Date.parse(fetchedAt) + officialWarningFreshMs] : []),
      ...expiries.split(",").map((value) => Date.parse(value)),
    ].filter((value) => value > now);
    const timer = window.setTimeout(
      () => setClock(Date.now()),
      Math.max(1, Math.min(...boundaries) - now),
    );
    return () => window.clearTimeout(timer);
  }, [fetchedAt, expiries, area, clock]);
  return {
    feed: feed
      ? { ...feed, refreshing: manual.busy, refreshError: manual.error }
      : manual.busy || manual.error
        ? {
            status: "unavailable" as const,
            entries: [],
            refreshing: manual.busy,
            refreshError: manual.error,
          }
        : null,
    retry: () => {
      void refreshManualWeather();
    },
  };
}
