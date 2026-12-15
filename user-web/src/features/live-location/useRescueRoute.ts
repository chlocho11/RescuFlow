import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type Route = { encoded: string; seconds: number; metres: number; calculatedAt: string };
export function useRescueRoute(reference?: string) {
  const [result, setResult] = useState<{ reference: string; state: string; route?: Route }>();
  useEffect(() => {
    if (!reference) return;
    const caseReference = reference;
    const controller = new AbortController();
    let timer: number | undefined;
    let busy = false;
    let hasEstimate = false;
    function markUnavailable() {
      setResult(previous => ({
        reference: caseReference, state: "unavailable",
        route: previous?.reference === caseReference ? previous.route : undefined,
      }));
    }
    async function load() {
      if (busy || controller.signal.aborted || document.hidden || !navigator.onLine) return;
      busy = true;
      window.clearTimeout(timer);
      let delay = 65_000;
      try {
        const { data, error } = await supabase.functions.invoke("rescue-route", {
          body: { reference: caseReference, hasEstimate }, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]),
        });
        if (error || !data) throw new Error("Route request failed");
        if (data.state === "ready") hasEstimate = true;
        if (data.state === "waiting_for_gps") delay = 10_000;
        if (!controller.signal.aborted) setResult(previous => ({
          reference: caseReference, state: data.state,
          route: data.state === "ready" ? data : previous?.reference === caseReference ? previous.route : undefined,
        }));
      } catch {
        if (!controller.signal.aborted) markUnavailable();
      } finally {
        busy = false;
        if (!controller.signal.aborted) timer = window.setTimeout(load, delay);
      }
    }
    void load();
    window.addEventListener("online", load);
    window.addEventListener("offline", markUnavailable);
    document.addEventListener("visibilitychange", load);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener("online", load);
      window.removeEventListener("offline", markUnavailable);
      document.removeEventListener("visibilitychange", load);
    };
  }, [reference]);
  return reference && result?.reference === reference ? result : undefined;
}
