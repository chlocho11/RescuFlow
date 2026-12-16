// Logic and data helpers for use Home Warning Feeds.
import { useEffect, useState, useSyncExternalStore } from "react";
import { readFavouriteTowns } from "../common/favouriteTowns";
import type { HomeArea } from "./homeAreas";
import {
  loadOfficialWarningCache,
  officialWarningFreshMs,
  selectOfficialWeatherWarnings,
  type OfficialWarningFeed,
} from "./officialWeatherWarnings";
import {
  manualWeatherEvent,
  manualWeatherSnapshot,
  refreshManualWeather,
} from "./manualWeatherRefresh";

// Handles listen for this feature.

const listen = (listener: () => void) => {
  window.addEventListener(manualWeatherEvent, listener);
  return () => window.removeEventListener(manualWeatherEvent, listener);
};

// Handles use Home Warning Feeds for this feature.
export function useHomeWarningFeeds(
  area: HomeArea,
  uid: string | undefined,
  enabled: boolean,
) {
  const [payload, setPayload] = useState<unknown>();
  const [now, setNow] = useState(Date.now);
  const manual = useSyncExternalStore(listen, manualWeatherSnapshot);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let loading = false;
    // Handles check for this feature.
    async function check() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const raw = await loadOfficialWarningCache(controller.signal);
        if (!controller.signal.aborted) {
          setPayload(raw);
          setNow(Date.now());
        }
      } finally {
        loading = false;
      }
    }
    void check();
    const interval = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
    };
  }, [enabled]);

  // Handles for Town for this feature.

  function forTown(town: HomeArea): OfficialWarningFeed | null {
    if (!enabled) return null;
    const checked = Math.max(now, manual.checkedAt ?? 0);
    const cache =
      payload === undefined
        ? null
        : selectOfficialWeatherWarnings(payload, town, checked);
    const refreshed =
      manual.payload &&
      selectOfficialWeatherWarnings(manual.payload, town, checked);
    const newest =
      refreshed?.fetchedAt &&
      (!cache?.fetchedAt ||
        Date.parse(refreshed.fetchedAt) >= Date.parse(cache.fetchedAt))
        ? refreshed
        : cache;
    return (
      newest && {
        ...newest,
        refreshing: manual.busy,
        refreshError: manual.error,
      }
    );
  }
  const feed = forTown(area);
  const favourites = [...new Set(readFavouriteTowns(uid))].map((town) => ({
    town,
    feed: forTown(town),
  }));
  const boundaries = [feed, ...favourites.map((item) => item.feed)].flatMap(
    (item) =>
      item?.status === "ready" && item.fetchedAt
        ? [
            Date.parse(item.fetchedAt) + officialWarningFreshMs,
            ...item.entries.map((entry) => Date.parse(entry.validTo)),
          ]
        : [],
  );
  const expiry = Math.min(...boundaries.filter((value) => value > now));
  useEffect(() => {
    if (!Number.isFinite(expiry)) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(1, expiry - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [expiry]);
  return {
    feed,
    favourites,
    retry: () => {
      void refreshManualWeather();
    },
  };
}
