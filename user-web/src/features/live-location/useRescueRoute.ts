// Logic and data helpers for use Rescue Route.
import { useEffect, useState, type RefObject } from "react";
import { supabase } from "../../lib/supabase";

type Route = {
  encoded: string;
  seconds: number;
  metres: number;
  calculatedAt: string;
  steps?: { encoded: string; instruction: string }[];
};
// Handles use Rescue Route for this feature.
export function useRescueRoute(
  reference?: string,
  offRoute?: RefObject<boolean>,
) {
  const [result, setResult] = useState<{
    reference: string;
    state: string;
    route?: Route;
  }>();
  useEffect(() => {
    if (!reference) return;
    const caseReference = reference;
    const controller = new AbortController();
    let timer: number | undefined;
    let busy = false;
    let hasEstimate = false;
    // Handles mark Unavailable for this feature.
    function markUnavailable() {
      setResult((previous) => ({
        reference: caseReference,
        state: "unavailable",
        route:
          previous?.reference === caseReference ? previous.route : undefined,
      }));
    }
    // Handles load for this feature.
    async function load() {
      if (
        busy ||
        controller.signal.aborted ||
        document.hidden ||
        !navigator.onLine
      )
        return;
      busy = true;
      window.clearTimeout(timer);
      let delay = 65_000;
      try {
        const { data, error } = await supabase.functions.invoke(
          "rescue-route",
          {
            body: {
              navigationReference: caseReference,
              hasEstimate: hasEstimate && !offRoute?.current,
            },
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(25_000),
            ]),
          },
        );
        const previousService =
          error?.context instanceof Response && error.context.status === 400;
        if (!previousService && (error || !data))
          throw new Error("Route request failed");
        const state =
          previousService ||
          (data.state === "ready" && data.destinationKind !== "submitted_sos")
            ? "unconfigured"
            : data.state;
        const clearEstimate =
          state === "positions_close" ||
          state.startsWith("waiting_for_") ||
          state === "unconfigured";
        if (clearEstimate) hasEstimate = false;
        if (state === "ready") hasEstimate = true;
        if (state.startsWith("waiting_for_") || state === "positions_close")
          delay = 10_000;
        if (state === "unconfigured") delay = 300_000;
        if (!controller.signal.aborted)
          setResult((previous) => ({
            reference: caseReference,
            state,
            route:
              state === "ready"
                ? data
                : !clearEstimate && previous?.reference === caseReference
                  ? previous.route
                  : undefined,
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
  }, [reference, offRoute]);
  return reference && result?.reference === reference ? result : undefined;
}
