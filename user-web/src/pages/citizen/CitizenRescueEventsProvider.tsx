// UI component for Citizen Rescue Events Provider.
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  notificationSource,
  projectRescueNotifications,
  rescueReadEvent,
  type NotificationRecord,
  type NotificationSnapshot,
} from "./notificationData";
import {
  trackingSource,
  trackingUpdateIntervalMs,
  type TrackingSnapshot,
  type TrackingSource,
} from "./trackingData";
export type CitizenRescueEvents = {
  uid?: string;
  trackingSnapshot?: TrackingSnapshot;
  notificationsSnapshot?: NotificationSnapshot;
  error?: boolean;
  retry(): void;
  markRead(id: string): Promise<void>;
  markRequestRead(reference: string): Promise<void>;
  notice?: NotificationRecord;
  dismissNotice(): void;
};
const Context = createContext<CitizenRescueEvents | undefined>(undefined);
// oxlint-disable-next-line react/only-export-components -- Co-located optional provider hook matches the feature context contract.
// Handles use Citizen Rescue Events for this feature.
export function useCitizenRescueEvents() {
  return useContext(Context);
}
type State = {
  uid: string;
  source: TrackingSource;
  trackingSnapshot?: TrackingSnapshot;
  notificationsSnapshot?: NotificationSnapshot;
  error?: boolean;
  notice?: NotificationRecord;
};
// Handles Citizen Rescue Events Provider for this feature.
export function CitizenRescueEventsProvider({
  uid,
  source = trackingSource,
  children,
}: {
  uid?: string;
  source?: TrackingSource;
  children: ReactNode;
}) {
  const [state, setState] = useState<State>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!uid) return;
    const actorUid = uid;
    const controller = new AbortController();
    let timer: number | undefined;
    let loading = false;
    let seen: Set<string> | undefined;
    // Handles publish for this feature.
    const publish = (snapshot: TrackingSnapshot) => {
      if (controller.signal.aborted) return;
      if (snapshot.status !== "ready") {
        setState({
          uid: actorUid,
          source,
          trackingSnapshot: snapshot,
          notificationsSnapshot: { status: "unavailable", records: [] },
          error: true,
        });
        return;
      }
      const notificationsSnapshot = projectRescueNotifications(
        actorUid,
        snapshot,
      );
      const fresh = seen
        ? notificationsSnapshot.records.filter((item) => !seen!.has(item.id))
        : [];
      seen = new Set(notificationsSnapshot.records.map((item) => item.id));
      const notice = fresh.sort(
        (a, b) => Date.parse(b.at) - Date.parse(a.at),
      )[0];
      setState((previous) => ({
        uid: actorUid,
        source,
        trackingSnapshot: snapshot,
        notificationsSnapshot,
        notice:
          notice ??
          (previous?.uid === actorUid && previous.source === source
            ? previous.notice
            : undefined),
      }));
    };
    // Handles schedule for this feature.
    const schedule = () => {
      window.clearTimeout(timer);
      if (!controller.signal.aborted && document.visibilityState === "visible")
        timer = window.setTimeout(read, trackingUpdateIntervalMs);
    };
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
      // Handles cancel for this feature.
      const cancel = () => readController.abort();
      controller.signal.addEventListener("abort", cancel, { once: true });
      let stop: (() => void) | undefined;
      const timeout = window.setTimeout(cancel, 10_000);
      try {
        const cancelled = new Promise<never>((_, reject) => {
          stop = () => reject(new Error("Read unavailable"));
          readController.signal.addEventListener("abort", stop, { once: true });
        });
        publish(
          await Promise.race([
            source.load({ actorUid, signal: readController.signal }),
            cancelled,
          ]),
        );
      } catch {
        if (!controller.signal.aborted)
          setState({
            uid: actorUid,
            source,
            error: true,
            trackingSnapshot: { status: "unavailable", records: [] },
            notificationsSnapshot: { status: "unavailable", records: [] },
          });
      } finally {
        window.clearTimeout(timeout);
        controller.signal.removeEventListener("abort", cancel);
        if (stop) readController.signal.removeEventListener("abort", stop);
        loading = false;
        schedule();
      }
    }
    // Handles resume for this feature.
    function resume() {
      window.clearTimeout(timer);
      if (document.visibilityState === "visible") void read();
    }
    // Handles receipts for this feature.
    function receipts() {
      setState((previous) =>
        previous?.uid === actorUid &&
        previous.source === source &&
        previous.trackingSnapshot
          ? {
              ...previous,
              notificationsSnapshot: projectRescueNotifications(
                actorUid,
                previous.trackingSnapshot,
              ),
            }
          : previous,
      );
    }
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("storage", receipts);
    window.addEventListener(rescueReadEvent, receipts);
    void read();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("storage", receipts);
      window.removeEventListener(rescueReadEvent, receipts);
    };
  }, [uid, source, attempt]);
  const current =
    state && state.uid === uid && state.source === source ? state : undefined;
  // Handles mark Read for this feature.
  async function markRead(id: string) {
    await notificationSource.markRead(id, {
      actorUid: uid,
      signal: new AbortController().signal,
    });
  }
  // Handles mark Request Read for this feature.
  async function markRequestRead(reference: string) {
    for (const item of current?.notificationsSnapshot?.records ?? [])
      if (item.reference === reference && !item.read) await markRead(item.id);
  }
  return (
    <Context
      value={{
        uid,
        trackingSnapshot: uid
          ? current?.trackingSnapshot
          : { status: "unavailable", records: [] },
        notificationsSnapshot: uid
          ? current?.notificationsSnapshot
          : { status: "unavailable", records: [] },
        error: current?.error,
        retry: () => {
          setState(undefined);
          setAttempt((value) => value + 1);
        },
        markRead,
        markRequestRead,
        notice: current?.notice,
        dismissNotice: () =>
          setState((previous) =>
            previous && previous.uid === uid
              ? { ...previous, notice: undefined }
              : previous,
          ),
      }}
    >
      {children}
    </Context>
  );
}
