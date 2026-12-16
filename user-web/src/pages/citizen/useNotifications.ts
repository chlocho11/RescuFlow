// Logic and data helpers for use Notifications.
import { useCitizenRescueEvents } from "./CitizenRescueEventsProvider";
import { useEffect, useState } from "react";
import { notificationSource } from "./notificationData";
import type {
  NotificationSnapshot,
  NotificationSource,
} from "./notificationData";
// Handles use Notifications for this feature.
export function useNotifications(
  dataSource: NotificationSource = notificationSource,
  actorUid?: string,
) {
  const shared = useCitizenRescueEvents();
  const useShared =
    dataSource === notificationSource && !!actorUid && shared?.uid === actorUid;
  const [state, setState] = useState<{
    source: NotificationSource;
    uid?: string;
    snapshot?: NotificationSnapshot;
    error?: boolean;
  }>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (useShared) return;
    const controller = new AbortController();
    let updated = false;
    // Handles publish for this feature.
    const publish = (snapshot: NotificationSnapshot) => {
      if (!controller.signal.aborted)
        setState({ source: dataSource, uid: actorUid, snapshot });
    };
    void dataSource
      .load({ actorUid, signal: controller.signal })
      .then((snapshot) => {
        if (!updated) publish(snapshot);
      })
      .catch(() => {
        if (!controller.signal.aborted && !updated)
          setState({ source: dataSource, uid: actorUid, error: true });
      });
    const unsubscribe = dataSource.subscribe?.(
      { actorUid, signal: controller.signal },
      (snapshot) => {
        updated = true;
        publish(snapshot);
      },
    );
    return () => {
      controller.abort();
      unsubscribe?.();
    };
  }, [dataSource, actorUid, retry, useShared]);
  if (useShared)
    return {
      snapshot: shared.notificationsSnapshot,
      error: shared.error,
      retry: shared.retry,
    };
  const current =
    state?.source === dataSource && state.uid === actorUid ? state : undefined;
  return {
    snapshot: current?.snapshot,
    error: current?.error,
    retry: () => {
      setState(undefined);
      setRetry((value) => value + 1);
    },
  };
}
