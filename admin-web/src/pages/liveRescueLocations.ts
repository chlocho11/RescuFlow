import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../../../user-web/src/lib/supabase";
import type { RescueParticipant } from "../../../user-web/src/features/live-location/ShareRescueLocation";

export type LiveRescueLocation = {
  reference: string; participant: RescueParticipant;
  latitude: number; longitude: number; accuracy: number; observed_at: string;
};

const staleAfter = 30_000;
const expiresAfter = 90_000;

export function rescueLocationAge(fix: LiveRescueLocation, now: number) {
  return Math.max(0, now - Date.parse(fix.observed_at));
}
export function rescueLocationIsStale(fix: LiveRescueLocation, now: number) {
  return rescueLocationAge(fix, now) >= staleAfter;
}

export function useLiveRescueLocations(enabled: boolean) {
  const [snapshot, setSnapshot] = useState<LiveRescueLocation[]>();
  const [error, setError] = useState(false);
  const [now, setNow] = useState(Date.now);
  const request = useRef<() => void>(() => {});
  const refresh = useCallback(() => request.current(), []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let poll: number | undefined;
    let inFlight = false;
    let pending = false;
    let lastStart = 0;
    const foreground = () => document.visibilityState !== "hidden" && navigator.onLine;
    function schedule() {
      if (!foreground() || controller.signal.aborted) return;
      if (inFlight) { pending = true; return; }
      if (timer === undefined) timer = window.setTimeout(() => {
        timer = undefined;
        void load();
      }, Math.max(0, 2_000 - (Date.now() - lastStart)));
    }
    async function load() {
      if (!foreground() || controller.signal.aborted) return;
      inFlight = true;
      lastStart = Date.now();
      window.clearTimeout(poll);
      try {
        const result = await supabase.rpc("admin_sos_live_locations")
          .abortSignal(AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)]));
        if (result.error || !Array.isArray(result.data)) throw new Error("Location feed unavailable");
        if (!controller.signal.aborted && foreground()) {
          setNow(Date.now());
          setSnapshot(result.data);
          setError(false);
        }
      } catch {
        if (!controller.signal.aborted) { setSnapshot(undefined); setError(true); }
      } finally {
        inFlight = false;
        if (!controller.signal.aborted && foreground()) {
          if (pending) { pending = false; schedule(); }
          else poll = window.setTimeout(schedule, 15_000);
        }
      }
    }
    function onResume() {
      setNow(Date.now());
      schedule();
    }
    function onOffline() { setSnapshot(undefined); setError(true); }
    request.current = schedule;
    if (navigator.onLine) schedule();
    else window.queueMicrotask(() => { if (!controller.signal.aborted) onOffline(); });
    const clock = window.setInterval(() => setNow(Date.now()), 5_000);
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("online", onResume);
    window.addEventListener("offline", onOffline);
    return () => {
      controller.abort();
      request.current = () => {};
      window.clearInterval(clock);
      window.clearTimeout(timer);
      window.clearTimeout(poll);
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("online", onResume);
      window.removeEventListener("offline", onOffline);
    };
  }, [enabled]);

  const locations = snapshot?.filter(fix => rescueLocationAge(fix, now) < expiresAfter);
  return { locations, now, error, refresh };
}
