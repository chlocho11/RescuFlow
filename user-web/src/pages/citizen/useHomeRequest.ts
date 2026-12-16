// Logic and data helpers for use Home Request.
import { useCitizenRescueEvents } from "./CitizenRescueEventsProvider";
import { useEffect, useState } from "react";
import type { HomeRequest } from "./homeData";
import {
  trackingSource,
  trackingUpdateIntervalMs,
  type TrackingSnapshot,
  type TrackingSource,
} from "./trackingData";

// Handles summarize for this feature.

function summarize(snapshot: TrackingSnapshot): HomeRequest {
  if (snapshot.status !== "ready") return { status: "unavailable" };
  const ordered = [...snapshot.records].sort(
    (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt),
  );
  const record =
    ordered.find(
      (item) => !["Completed", "Rejected", "Cancelled"].includes(item.status),
    ) ?? ordered[0];
  return record
    ? {
        status: "ready",
        id: record.reference,
        reference: record.reference,
        label: record.status,
        submittedAt: record.submittedAt,
      }
    : { status: "empty" };
}

/** An owned, confirmed summary; private report facts remain in Track. */
// Handles use Home Request for this feature.
export function useHomeRequest(
  uid?: string,
  source: TrackingSource = trackingSource,
): HomeRequest | null {
  const shared = useCitizenRescueEvents();
  const useShared = source === trackingSource && !!uid && shared?.uid === uid;
  const [state, setState] = useState<{
    uid: string;
    source: TrackingSource;
    request: HomeRequest;
  }>();
  useEffect(() => {
    if (!uid || useShared) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let loading = false;
    // Handles schedule for this feature.
    function schedule() {
      window.clearTimeout(timer);
      if (!controller.signal.aborted && document.visibilityState === "visible")
        timer = window.setTimeout(read, trackingUpdateIntervalMs);
    }
    // Handles read for this feature.
    async function read() {
      window.clearTimeout(timer);
      if (
        controller.signal.aborted ||
        loading ||
        document.visibilityState !== "visible"
      )
        return;
      loading = true;
      const readController = new AbortController();
      // Handles cancel Read for this feature.
      const cancelRead = () => readController.abort();
      controller.signal.addEventListener("abort", cancelRead, { once: true });
      let timeout: number | undefined;
      let stopWaiting: (() => void) | undefined;
      try {
        const cancelled = new Promise<never>((_, reject) => {
          stopWaiting = () => reject(new Error("Request read cancelled."));
          readController.signal.addEventListener("abort", stopWaiting, {
            once: true,
          });
        });
        timeout = window.setTimeout(cancelRead, 10_000);
        const snapshot = await Promise.race([
          source.load({ actorUid: uid, signal: readController.signal }),
          cancelled,
        ]);
        if (!controller.signal.aborted)
          setState({ uid: uid!, source, request: summarize(snapshot) });
      } catch {
        if (!controller.signal.aborted)
          setState({ uid: uid!, source, request: { status: "unavailable" } });
      } finally {
        window.clearTimeout(timeout);
        controller.signal.removeEventListener("abort", cancelRead);
        if (stopWaiting)
          readController.signal.removeEventListener("abort", stopWaiting);
        loading = false;
        schedule();
      }
    }
    // Handles resume for this feature.
    function resume() {
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") void read();
    }
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    void read();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [uid, source, useShared]);
  if (!uid) return { status: "unavailable" };
  if (useShared)
    return shared.trackingSnapshot ? summarize(shared.trackingSnapshot) : null;
  return state?.uid === uid && state.source === source ? state.request : null;
}
