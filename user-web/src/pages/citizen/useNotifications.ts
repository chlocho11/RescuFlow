import { useEffect, useState } from "react";
import { notificationSource } from "./notificationData";
import type { NotificationSnapshot, NotificationSource } from "./notificationData";
export function useNotifications(dataSource: NotificationSource = notificationSource, actorUid?: string) {
  const [state, setState] = useState<{ source: NotificationSource; uid?: string; snapshot?: NotificationSnapshot; error?: boolean }>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void dataSource.load({ actorUid, signal: controller.signal }).then(snapshot => {
      if (!controller.signal.aborted) setState({ source: dataSource, uid: actorUid, snapshot });
    }).catch(() => { if (!controller.signal.aborted) setState({ source: dataSource, uid: actorUid, error: true }); });
    return () => controller.abort();
  }, [dataSource, actorUid, retry]);
  const current = state?.source === dataSource && state.uid === actorUid ? state : undefined;
  return { snapshot: current?.snapshot, error: current?.error, retry: () => { setState(undefined); setRetry(value => value + 1); } };
}
