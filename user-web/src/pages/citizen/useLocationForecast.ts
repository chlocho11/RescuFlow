// Logic and data helpers for use Location Forecast.
import { useEffect, useRef, useState } from "react";
import { rainForecastFreshMs } from "../../../../supabase/functions/location-forecast/rainAdvisories";
import type { HomeArea } from "./homeAreas";
import { loadLocationForecast } from "./openMeteoForecast";
type Forecast = Awaited<ReturnType<typeof loadLocationForecast>>;
// Handles use Location Forecast for this feature.
export function useLocationForecast(area: HomeArea, enabled = true) {
  const [state, setState] = useState<{
    area: HomeArea;
    data: Forecast | null;
    failed: boolean;
    loading: boolean;
  }>({ area, data: null, failed: false, loading: true });
  const [now, setNow] = useState(Date.now);
  const retryRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let pending = false;
    let nextRefresh = -Infinity;
    let current: Forecast | null = null;
    let failed = false;
    let controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    // Handles visible for this feature.
    const visible = () => document.visibilityState !== "hidden";
    // Handles schedule for this feature.
    function schedule() {
      clearTimeout(timer);
      if (disposed || !visible()) return;
      const time = Date.now();
      const sceneExpiry = current?.current
        ? Date.parse(current.current.time + "+08:00") + 30 * 60_000
        : NaN;
      const boundaries = [
        time + 60_000,
        nextRefresh,
        sceneExpiry,
        ...(current
          ? [
              current.fetchedAt + rainForecastFreshMs,
              ...current.hours.map((hour) => Date.parse(hour.at)),
            ]
          : []),
      ];
      const next = Math.min(...boundaries.filter((value) => value > time));
      timer = setTimeout(tick, next - time);
    }
    // Handles refresh for this feature.
    async function refresh() {
      if (disposed || pending || !visible()) return;
      pending = true;
      // A failed or already-stale response keeps the normal bounded retry cadence.
      nextRefresh = Date.now() + rainForecastFreshMs;
      controller = new AbortController();
      setState({ area, data: current, failed, loading: true });
      try {
        const value = await loadLocationForecast(area, controller.signal);
        if (disposed || controller.signal.aborted) return;
        current = value;
        failed = false;
        const expiresAt = value.fetchedAt + rainForecastFreshMs;
        if (
          !value.stale &&
          value.fetchedAt <= Date.now() &&
          expiresAt > Date.now()
        )
          nextRefresh = expiresAt;
      } catch {
        if (disposed || controller.signal.aborted) return;
        failed = true;
      } finally {
        if (!disposed) {
          pending = false;
          setNow(Date.now());
          setState({ area, data: current, failed, loading: false });
          schedule();
        }
      }
    }
    // Handles tick for this feature.
    function tick() {
      if (disposed) return;
      setNow(Date.now());
      if (visible() && Date.now() >= nextRefresh) void refresh();
      schedule();
    }
    retryRef.current = () => {
      void refresh();
    };
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    window.addEventListener("pageshow", tick);
    tick();
    return () => {
      disposed = true;
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, [area, enabled]);
  const current = state.area === area ? state.data : null;
  const hours =
    current?.hours.filter((hour) => Date.parse(hour.at) > now) ?? [];
  const data = current
    ? {
        ...current,
        hours,
        stale:
          current.stale ||
          state.failed ||
          now < current.fetchedAt ||
          now - current.fetchedAt >= rainForecastFreshMs ||
          hours.length < 24,
      }
    : null;
  return {
    data,
    failed: state.area === area && state.failed,
    loading: state.area !== area || state.loading,
    retry: () => retryRef.current(),
  };
}
