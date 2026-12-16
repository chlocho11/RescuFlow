// UI component for Monitoring Alerts Provider.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CitizenMapRecord } from "../../components/maps/citizenMapData";
import { monitoringUpdatedEvent } from "../../components/data/monitoringRefresh";
import { useSelectedForecastArea } from "../../pages/citizen/selectedForecastArea";
import {
  selectMonitoringAlerts,
  selectMonitoringObservations,
  type MonitoringAlert,
} from "./monitoringAlerts";
import type { HomeArea } from "../../pages/citizen/homeAreas";
import {
  parsePresentationState,
  planMonitoringNotices,
  type MonitoringNotice,
  type PresentationState,
} from "./monitoringPresentation";
import { retainActiveReceipts } from "./monitoringReceipts";

type MonitoringSnapshot = {
  records: CitizenMapRecord[];
  unavailable: boolean;
  unavailableKinds?: MonitoringAlert["kind"][];
};
export type MonitoringSource = (
  signal: AbortSignal,
) => Promise<MonitoringSnapshot>;
const source: MonitoringSource = async (signal) => {
  const [water, rain] = await Promise.all([
    import("../../components/maps/selangorWaterLevels").then((module) =>
      module.loadSelangorWaterLevels(signal),
    ),
    import("../../components/maps/jpsRainfall").then((module) =>
      module.loadJpsRainfall(signal),
    ),
  ]);
  const unavailableKinds: MonitoringAlert["kind"][] = [];
  if (water.riverUnavailable) unavailableKinds.push("water");
  if (rain.rainfallUnavailable) unavailableKinds.push("rainfall");
  return {
    records: [
      ...(water.riverUnavailable ? [] : water.records),
      ...(rain.rainfallUnavailable ? [] : rain.records),
    ],
    unavailable: !!unavailableKinds.length,
    unavailableKinds,
  };
};
type Feed = {
  area: HomeArea;
  scope: string;
  alerts: MonitoringAlert[];
  pending: MonitoringAlert[];
  noticeGroups: MonitoringNotice[];
  clientNotices: boolean;
  unread: number;
  loading: boolean;
  unavailable: boolean;
  unavailableKinds: MonitoringAlert["kind"][];
  acknowledge(ids: string[]): void;
  reload(): void;
};
const Context = createContext<Feed | undefined>(undefined);
const empty: Feed = {
  area: "Klang",
  scope: "",
  alerts: [],
  pending: [],
  unread: 0,
  loading: false,
  unavailable: false,
  unavailableKinds: [],
  noticeGroups: [],
  clientNotices: true,
  acknowledge: () => {},
  reload: () => {},
};
// Handles use Monitoring Alerts for this feature.
export const useMonitoringAlerts = () => useContext(Context) ?? empty;
// Handles read Ids for this feature.
function readIds(key: string): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(ids)
      ? ids.filter((id): id is string => typeof id === "string").slice(-1000)
      : [];
  } catch {
    return [];
  }
}
const day = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kuala_Lumpur",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Handles Monitoring Alerts Provider for this feature.
export function MonitoringAlertsProvider({
  children,
  scope,
  source: load = source,
  clientNotices = true,
}: {
  children: ReactNode;
  scope: string;
  source?: MonitoringSource;
  clientNotices?: boolean;
}) {
  const area = useSelectedForecastArea();
  const key = JSON.stringify([scope, area]);
  const [now, setNow] = useState(Date.now);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<MonitoringSnapshot & { key: string }>();
  const [memory, setMemory] = useState<{ key: string; ids: string[] }>();
  const presentationMemory = useRef(new Map<string, PresentationState>());
  const [noticeState, setNoticeState] = useState<{
    key: string;
    groups: MonitoringNotice[];
  }>();
  const [storageRevision, setStorageRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    // Handles refresh for this feature.
    async function refresh() {
      if (pending || controller.signal.aborted) return;
      pending = true;
      try {
        const next = await load(controller.signal);
        if (!controller.signal.aborted) {
          setResult({ key, ...next });
          setNow(Date.now());
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ key, records: [], unavailable: true });
          setNow(Date.now());
        }
      } finally {
        pending = false;
      }
    }
    // Handles resume for this feature.
    const resume = () => {
      setNow(Date.now());
      if (!document.hidden) void refresh();
    };
    void refresh();
    const timer = window.setInterval(resume, 60_000);
    window.addEventListener(monitoringUpdatedEvent, resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener(monitoringUpdatedEvent, resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [key, load, revision]);
  const current = result?.key === key ? result : undefined;
  const alerts = useMemo(
    () => selectMonitoringAlerts(current?.records ?? [], area, now),
    [current, area, now],
  );
  useEffect(() => {
    const expiry = Math.min(
      ...alerts
        .map((item) => Date.parse(item.observedAt) + 30 * 60000)
        .filter((time) => time > now),
    );
    if (!Number.isFinite(expiry)) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(1, expiry - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [alerts, now]);
  useEffect(() => {
    if (!current || !clientNotices) return;
    const presentationKey = "rescuflow:monitoring-presentation:" + key;
    let previous = presentationMemory.current.get(presentationKey);
    if (!previous)
      try {
        previous = parsePresentationState(
          JSON.parse(localStorage.getItem(presentationKey) || "null"),
        );
      } catch {
        /* Use session memory when storage is unavailable. */
      }
    const planned = planMonitoringNotices(
      selectMonitoringObservations(current.records, area, now),
      previous,
      now,
    );
    presentationMemory.current.set(presentationKey, planned.state);
    try {
      localStorage.setItem(presentationKey, JSON.stringify(planned.state));
    } catch {
      /* In-memory group dismissal remains available. */
    }
    setNoticeState((old) => {
      const active = new Set(alerts.map((item) => item.id));
      const kept =
        old?.key === key
          ? old.groups.filter((group) =>
              group.alertIds.every((id) => active.has(id)),
            )
          : [];
      return { key, groups: [...kept, ...planned.notices].slice(-4) };
    });
  }, [current, area, now, key, clientNotices, alerts]);
  const receiptKey = `rescuflow:monitoring-read:${JSON.stringify([scope, area, day.format(now)])}`;
  const stored = useMemo(() => {
    void storageRevision;
    return readIds(receiptKey);
  }, [receiptKey, storageRevision]);
  const read = memory?.key === receiptKey ? memory.ids : stored;
  const pending = alerts.filter((item) => !read.includes(item.id));
  const unavailableKinds = useMemo<MonitoringAlert["kind"][]>(
    () =>
      current?.unavailableKinds ??
      (current?.unavailable ? ["water", "rainfall"] : []),
    [current],
  );
  // A confirmed clear/expired state rearms a later threshold crossing. Failed
  // source reads must not clear acknowledgements and cause repeat pop-ups.
  useEffect(() => {
    if (!current) return;
    const kept = retainActiveReceipts(read, alerts, unavailableKinds);
    if (kept.length === read.length) return;
    try {
      localStorage.setItem(receiptKey, JSON.stringify(kept));
    } catch {
      /* Session fallback below. */
    }
    setMemory({ key: receiptKey, ids: kept });
  }, [current, alerts, read, receiptKey, unavailableKinds]);
  const acknowledge = useCallback(
    (ids: string[]) => {
      const existing =
        memory?.key === receiptKey ? memory.ids : readIds(receiptKey);
      const accepted = new Set(alerts.map((item) => item.id));
      const next = [
        ...new Set([...existing, ...ids.filter((id) => accepted.has(id))]),
      ].slice(-1000);
      try {
        localStorage.setItem(receiptKey, JSON.stringify(next));
      } catch {
        /* In-memory read state remains usable. */
      }
      setMemory({ key: receiptKey, ids: next });
    },
    [alerts, receiptKey, memory],
  );
  useEffect(() => {
    // Handles update for this feature.
    const update = (event: StorageEvent) => {
      if (event.key === receiptKey || event.key === null) {
        setMemory(undefined);
        setStorageRevision((value) => value + 1);
      }
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, [receiptKey]);
  return (
    <Context.Provider
      value={{
        area,
        scope: key,
        alerts,
        pending,
        clientNotices,
        noticeGroups:
          clientNotices && noticeState?.key === key ? noticeState.groups : [],
        unread: clientNotices ? pending.length : 0,
        loading: !current,
        unavailable: current?.unavailable ?? false,
        unavailableKinds,
        acknowledge,
        reload: () => setRevision((value) => value + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
