// UI component for App Notifications.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSelectedForecastArea } from "../../pages/citizen/selectedForecastArea";
import {
  appNotificationSource,
  type AppNotification,
  type AppNotificationRole,
  type AppNotificationSource,
} from "./appNotificationData";

type Feed = {
  status: "loading" | "ready" | "unavailable";
  records: AppNotification[];
  unread: number;
  notice?: AppNotification;
  dismiss(): void;
  reload(): void;
  markRead(ids: string[]): Promise<void>;
  error: string;
};
const empty: Feed = {
  status: "ready",
  records: [],
  unread: 0,
  dismiss() {},
  reload() {},
  async markRead() {},
  error: "",
};
const Context = createContext<Feed>(empty);
// Handles use App Notifications for this feature.
export const useAppNotifications = () => useContext(Context);
// Handles monitoring Notification for this feature.
export const monitoringNotification = (event: AppNotification) =>
  event.kind === "monitoring_water" || event.kind === "monitoring_rainfall";
// Handles grouped Monitoring Notification for this feature.
export const groupedMonitoringNotification = (event: AppNotification) =>
  (monitoringNotification(event) || event.kind === "pps") &&
  event.details.grouped === true;
// Handles quiet Legacy Monitoring for this feature.
const quietLegacyMonitoring = (event: AppNotification) =>
  monitoringNotification(event) && !groupedMonitoringNotification(event);
// Receipts contain event IDs only; a per-account Web Lock prevents two open tabs
// from both sounding for the same newly loaded event. Push has its own receipt.
// Handles claim Presentation for this feature.
async function claimPresentation(uid: string, event: AppNotification) {
  const key = `rescuflow:notification-presented:${uid}`;
  // Handles claim for this feature.
  const claim = () => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(key) || "[]");
      const saved: Array<{ id: string; expires: number }> = Array.isArray(raw)
        ? raw.filter(
            (item) =>
              item &&
              typeof item.id === "string" &&
              Number.isFinite(item.expires) &&
              item.expires > Date.now(),
          )
        : [];
      if (saved.some((item) => item.id === event.id)) return false;
      localStorage.setItem(
        key,
        JSON.stringify(
          [
            ...saved,
            { id: event.id, expires: Date.parse(event.expiresAt) },
          ].slice(-200),
        ),
      );
    } catch {
      /* In-memory seen IDs remain the fallback when storage is denied. */
    }
    return true;
  };
  return navigator.locks ? navigator.locks.request(key, claim) : claim();
}
// Handles App Notifications Provider for this feature.
export function AppNotificationsProvider({
  uid,
  role,
  source = appNotificationSource,
  children,
}: {
  uid?: string;
  role: AppNotificationRole;
  source?: AppNotificationSource;
  children: ReactNode;
}) {
  // Remount on identity/role changes so no previous account's feed or popup survives.
  return (
    <AccountNotifications
      key={JSON.stringify([uid, role])}
      uid={uid}
      role={role}
      source={source}
    >
      {children}
    </AccountNotifications>
  );
}
// Handles Account Notifications for this feature.
function AccountNotifications({
  uid,
  role,
  source,
  children,
}: {
  uid?: string;
  role: AppNotificationRole;
  source: AppNotificationSource;
  children: ReactNode;
}) {
  const area = useSelectedForecastArea();
  const selectedArea = useRef(area);
  useEffect(() => {
    selectedArea.current = area;
  }, [area]);
  const [snapshot, setSnapshot] = useState<{
    status: Feed["status"];
    records: AppNotification[];
  }>({ status: uid ? "loading" : "ready", records: [] });
  const [revision, setRevision] = useState(0),
    [notice, setNotice] = useState<AppNotification>(),
    [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const seen = useRef<Set<string> | undefined>(undefined),
    controller = useRef<AbortController | null>(null);
  const current = useRef<AppNotification[]>([]),
    readPending = useRef(new Set<string>());
  const confirmedRead = useRef(new Set<string>());
  const visibleChat = useRef<
    { reference: string; messageIds: string[] } | undefined
  >(undefined);
  const markRead = useCallback(
    async (ids: string[]) => {
      const signal = controller.current?.signal;
      const accepted = ids.filter(
        (id) =>
          current.current.some((item) => item.id === id && !item.read) &&
          !readPending.current.has(id),
      );
      if (!uid || !signal || signal.aborted || !accepted.length) return;
      accepted.forEach((id) => readPending.current.add(id));
      try {
        await source.markRead(uid, accepted, signal);
        if (!signal.aborted) {
          accepted.forEach((id) => confirmedRead.current.add(id));
          current.current = current.current.map((item) =>
            confirmedRead.current.has(item.id) ? { ...item, read: true } : item,
          );
          setError("");
          setSnapshot((previous) => ({
            ...previous,
            records: previous.records.map((item) =>
              accepted.includes(item.id) ? { ...item, read: true } : item,
            ),
          }));
          setNotice((previous) =>
            previous && accepted.includes(previous.id) ? undefined : previous,
          );
        }
      } catch {
        if (!signal.aborted)
          setError("Read state could not be saved. Try again.");
      } finally {
        accepted.forEach((id) => readPending.current.delete(id));
      }
    },
    [uid, source],
  );
  useEffect(() => {
    const lifetime = new AbortController();
    controller.current = lifetime;
    let pending = false;
    // Handles refresh for this feature.
    async function refresh() {
      if (!uid || pending || lifetime.signal.aborted || document.hidden) return;
      pending = true;
      try {
        const result = await source.load(uid, lifetime.signal);
        if (lifetime.signal.aborted) return;
        const records = result.records.map((item) =>
          confirmedRead.current.has(item.id) ? { ...item, read: true } : item,
        );
        current.current = records;
        setSnapshot({ ...result, records });
        if (result.status === "ready") {
          if (seen.current) {
            const fresh = records.find(
              (item) =>
                !item.read &&
                !quietLegacyMonitoring(item) &&
                (!(monitoringNotification(item) || item.kind === "pps") ||
                  role === "admin" ||
                  item.area === selectedArea.current) &&
                item.details.pushEligible !== false &&
                !seen.current!.has(item.id) &&
                Date.parse(item.expiresAt) > Date.now(),
            );
            if (
              fresh &&
              (await claimPresentation(uid, fresh)) &&
              !lifetime.signal.aborted
            )
              setNotice(fresh);
            result.records.forEach((item) => seen.current!.add(item.id));
          } else seen.current = new Set(result.records.map((item) => item.id));
          const chat = visibleChat.current;
          if (chat)
            void markRead(
              result.records
                .filter(
                  (item) =>
                    item.kind === "chat" &&
                    item.reference === chat.reference &&
                    chat.messageIds.includes(String(item.details.messageId)),
                )
                .map((item) => item.id),
            );
        }
      } catch {
        if (!lifetime.signal.aborted) {
          current.current = [];
          setSnapshot({ status: "unavailable", records: [] });
        }
      } finally {
        pending = false;
      }
    }
    // Handles resume for this feature.
    const resume = () => {
      setNow(Date.now());
      void refresh();
    };
    void refresh();
    const timer = window.setInterval(resume, 5000);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    navigator.serviceWorker?.addEventListener("message", resume);
    return () => {
      lifetime.abort();
      window.clearInterval(timer);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
      navigator.serviceWorker?.removeEventListener("message", resume);
    };
  }, [uid, role, source, revision, markRead]);
  useEffect(() => {
    // Handles read for this feature.
    const read = (event: Event) => {
      // Handles detail for this feature.
      const detail = (event as CustomEvent).detail;
      if (
        document.hidden ||
        !detail ||
        typeof detail.reference !== "string" ||
        !Array.isArray(detail.messageIds)
      )
        return;
      visibleChat.current = {
        reference: detail.reference,
        messageIds: detail.messageIds.filter(
          (id: unknown): id is string => typeof id === "string",
        ),
      };
      void markRead(
        current.current
          .filter(
            (item) =>
              item.kind === "chat" &&
              item.reference === detail.reference &&
              detail.messageIds.includes(item.details.messageId),
          )
          .map((item) => item.id),
      );
    };
    // Handles leave for this feature.
    const leave = () => {
      visibleChat.current = undefined;
    };
    window.addEventListener("rescuflow:chat-visible", read);
    window.addEventListener("rescuflow:chat-hidden", leave);
    return () => {
      window.removeEventListener("rescuflow:chat-visible", read);
      window.removeEventListener("rescuflow:chat-hidden", leave);
    };
  }, [markRead]);
  const records = snapshot.records.filter(
    (item) =>
      !(monitoringNotification(item) || item.kind === "pps") ||
      ((role === "admin" || item.area === area) &&
        Date.parse(item.expiresAt) > now),
  );
  return (
    <Context.Provider
      value={{
        status: snapshot.status,
        records,
        unread: records.filter(
          (item) => !quietLegacyMonitoring(item) && !item.read,
        ).length,
        notice:
          notice &&
          (!(monitoringNotification(notice) || notice.kind === "pps") ||
            role === "admin" ||
            notice.area === area)
            ? notice
            : undefined,
        dismiss: () => setNotice(undefined),
        reload: () => setRevision((value) => value + 1),
        markRead,
        error,
      }}
    >
      {children}
    </Context.Provider>
  );
}
