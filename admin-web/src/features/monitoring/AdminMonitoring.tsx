// UI component for Admin Monitoring.
import { useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import {
  CheckCircle2,
  CloudRain,
  House,
  RefreshCw,
  Search,
  Waves,
} from "lucide-react";
import { Dialog } from "../../../../user-web/src/components/ui";
import water from "../../../../user-web/src/components/maps/selangorJpsStations.json";
import rain from "../../../../user-web/src/components/maps/jpsRainfallStations.json";
import {
  loadMonitoringPayload,
  type MonitoringKind,
} from "../../../../user-web/src/features/monitoring-data/publishedMonitoring";
import {
  MonitoringCommandError,
  adminMonitoringSource,
  type MonitoringAdminSource,
  type MonitoringState,
} from "./monitoringAdminData";
import "./AdminMonitoring.css";
const titles = { water: "Water level", rainfall: "Rainfall", pps: "Shelter" };
// Handles date for this feature.
const date = (value: unknown) =>
  typeof value === "string" && Number.isFinite(Date.parse(value))
    ? new Intl.DateTimeFormat("en-MY", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kuala_Lumpur",
      }).format(new Date(value)) + " MYT"
    : "No observation time";
// Handles number for this feature.
const number = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;
type Row = {
  id: string;
  name: string;
  area: string;
  reading: string;
  status: string;
  tone: string;
  at: unknown;
};
// Handles rows for this feature.
function rows(
  kind: MonitoringKind,
  payload: Record<string, unknown> | undefined,
  now: number,
): Row[] {
  // Handles entries for this feature.
  const entries = (
    Array.isArray(payload?.[kind === "pps" ? "shelters" : "stations"])
      ? payload![kind === "pps" ? "shelters" : "stations"]
      : []
  ) as Record<string, unknown>[];
  if (kind === "pps")
    return entries.map((item) => {
      const occupancy = number(item.occupancyPercent),
        at =
          typeof item.sourceUpdatedAt === "string"
            ? Date.parse(item.sourceUpdatedAt)
            : NaN,
        fresh = Number.isFinite(at) && at <= now && now - at < 1800000;
      return {
        id: String(item.id),
        name: String(item.name),
        area: String(item.district),
        reading:
          occupancy === null ? "Capacity unknown" : `${occupancy}% occupied`,
        status: !Number.isFinite(at)
          ? "No observation time"
          : !fresh
            ? "—"
            : occupancy !== null && occupancy >= 100
              ? "Full"
              : occupancy !== null && occupancy >= 80
                ? "80% capacity"
                : occupancy !== null && occupancy >= 50
                  ? "50% capacity"
                  : "Open",
        tone: !fresh
          ? "unknown"
          : occupancy !== null && occupancy >= 100
            ? "danger"
            : occupancy !== null && occupancy >= 80
              ? "warning"
              : "normal",
        at: item.sourceUpdatedAt,
      };
    });
  return (kind === "water" ? water : rain).map((station) => {
    const entry = entries.find(
      (item) =>
        item.historyKey === station.historyKey &&
        (kind === "water" ||
          item.state === ("state" in station ? station.state : undefined)),
    );
    const value =
      entry?.sourceStatus === "read"
        ? number(entry[kind === "water" ? "levelM" : "oneHourMm"])
        : null;
    const observed =
      typeof entry?.observedAt === "string"
        ? Date.parse(entry.observedAt)
        : NaN;
    const fresh =
      Number.isFinite(observed) && observed <= now && now - observed < 1800000;
    let status = value === null ? "No reading" : !fresh ? "—" : "Normal",
      tone = value === null || !fresh ? "unknown" : "normal";
    if (value !== null && fresh) {
      const limits = entry?.thresholds as Record<string, unknown> | null;
      if (
        kind === "water" &&
        limits &&
        number(limits.warningM) !== null &&
        number(limits.dangerM) !== null
      ) {
        if (value >= Number(limits.dangerM)) {
          status = "Danger";
          tone = "danger";
        } else if (value >= Number(limits.warningM)) {
          status = "Warning";
          tone = "warning";
        }
      } else if (kind === "water") {
        status = "Unclassified";
        tone = "unknown";
      } else if (value > 30) {
        status = "Danger";
        tone = "danger";
      } else if (value >= 11) {
        status = "Warning";
        tone = "warning";
      }
    }
    return {
      id:
        kind === "water"
          ? station.historyKey
          : `${"state" in station ? station.state : ""}:${station.historyKey}`,
      name: station.name,
      area: station.district,
      reading:
        value === null
          ? "—"
          : kind === "water"
            ? `${value.toFixed(2)} m`
            : `${value.toFixed(1)} mm / hour`,
      status,
      tone,
      at: entry?.observedAt,
    };
  });
}
// Handles Admin Monitoring for this feature.
export function AdminMonitoring() {
  const uid = useOutletContext<string>();
  return <MonitoringWorkspace uid={uid} />;
}
// Handles Monitoring Workspace for this feature.
export function MonitoringWorkspace({
  uid,
  source = adminMonitoringSource,
}: {
  uid?: string;
  source?: MonitoringAdminSource;
}) {
  return <Workspace key={uid ?? "signed-out"} uid={uid} source={source} />;
}
// Handles Workspace for this feature.
function Workspace({
  uid,
  source,
}: {
  uid?: string;
  source: MonitoringAdminSource;
}) {
  const [kind, setKind] = useState<MonitoringKind>("water"),
    [state, setState] = useState<MonitoringState>({
      published: [],
      drafts: [],
    });
  const [loading, setLoading] = useState(!!uid),
    [busy, setBusy] = useState<"capture" | "publish" | null>(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [query, setQuery] = useState(""),
    [searchText, setSearchText] = useState(""),
    [area, setArea] = useState(""),
    [preview, setPreview] = useState(true),
    [confirm, setConfirm] = useState(false),
    [revision, setRevision] = useState(0),
    [now, setNow] = useState(Date.now);
  const [retryTimes, setRetryTimes] = useState<Partial<Record<MonitoringKind, number>>>({}),
    [errorAction, setErrorAction] = useState<"load" | "collect">("load");
  const retryAt = retryTimes[kind] ?? 0;
  const setRetryAt = (at: number) => setRetryTimes(previous => ({ ...previous, [kind]: at }));
  const wait = Math.max(0, Math.ceil((retryAt - now) / 1000));
  useEffect(() => {
    if (!wait) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [wait]);
  const [fallback, setFallback] = useState<{
    kind: MonitoringKind;
    payload: Record<string, unknown>;
  }>();
  const cancel = useRef<HTMLButtonElement>(null),
    lifetime = useRef<AbortController | null>(null),
    commands = useRef(new Map<string, string>()),
    locked = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!uid) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    void source
      .load(uid, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setState(result);
          setError("");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setErrorAction("load");
          setError("Monitoring workspace could not load. Retry to connect.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [uid, source, revision]);
  useEffect(() => {
    if (
      source !== adminMonitoringSource ||
      state.published.some((item) => item.kind === kind)
    )
      return;
    const controller = new AbortController(),
      names = {
        water: "jps-water-levels",
        rainfall: "jps-rainfall",
        pps: "jkm-shelters",
      };
    void loadMonitoringPayload(
      kind,
      `${import.meta.env.BASE_URL}data/${names[kind]}.json`,
      controller.signal,
    )
      .then((payload) => {
        if (
          !controller.signal.aborted &&
          payload &&
          typeof payload === "object"
        )
          setFallback({ kind, payload: payload as Record<string, unknown> });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [kind, source, state.published]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const draft = state.drafts.find((item) => item.kind === kind),
    published = state.published.find((item) => item.kind === kind);
  const showingDraft = preview && !!draft,
    payload = showingDraft
      ? draft.payload
      : (published?.payload ??
        (fallback?.kind === kind ? fallback.payload : undefined));
  const records = useMemo(() => rows(kind, payload, now), [kind, payload, now]);
  const areas = [...new Set(records.map((item) => item.area))].sort();
  const visible = records.filter(
    (item) =>
      (!area || item.area === area) &&
      `${item.name} ${item.area}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  // Handles prepare for this feature.
  async function prepare() {
    const signal = lifetime.current?.signal;
    if (!uid || !signal || locked.current || retryAt > Date.now()) return;
    const started = Date.now();
    locked.current = true;
    setBusy("capture");
    setError("");
    setMessage("");
    try {
      const ready = await source.prepare(uid, kind, "collect", undefined, signal);
      if (signal.aborted) return;
      setState((previous) => ({
        ...previous,
        drafts: [
          ready,
          ...previous.drafts.filter((item) => item.kind !== kind),
        ],
      }));
      setPreview(true);
      setNow(Date.now());
      setRetryAt(Math.max(Date.now(), started + 65000));
    } catch (reason) {
      if (!signal.aborted) {
        if (reason instanceof MonitoringCommandError && reason.status === 429) {
          setRetryAt(Date.now() + reason.retryAfterSeconds * 1000);
          setNow(Date.now());
          setError("");
        } else {
          setErrorAction("collect");
          setError(
            reason instanceof Error
              ? reason.message
              : "Preview could not be prepared.",
          );
        }
      }
    } finally {
      locked.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }
  // Handles publish for this feature.
  async function publish() {
    const signal = lifetime.current?.signal;
    if (!uid || !draft || !signal || locked.current) return;
    const command = commands.current.get(draft.id) ?? crypto.randomUUID();
    commands.current.set(draft.id, command);
    locked.current = true;
    setBusy("publish");
    setError("");
    try {
      const result = await source.publish(uid, draft.id, command, signal);
      if (signal.aborted) return;
      if (result.kind !== kind)
        throw Error("Publication did not match the preview.");
      setState((previous) => ({
        published: [
          {
            kind,
            payload: draft.payload,
            revision: result.revision,
            publishedAt: result.publishedAt,
          },
          ...previous.published.filter((item) => item.kind !== kind),
        ],
        drafts: previous.drafts.filter((item) => item.id !== draft.id),
      }));
      const ingestion = result.report.ingestion as
        | Record<string, unknown>
        | undefined;
      const queued = number(
        ingestion?.eventsCreated ?? ingestion?.notifications,
      );
      setMessage(
        `Published revision ${result.revision}.${queued === null ? " Notification checks completed." : ` ${queued} notification${queued === 1 ? "" : "s"} queued.`}`,
      );
      setPreview(false);
      setConfirm(false);
    } catch (reason) {
      if (!signal.aborted)
        setError(
          reason instanceof Error
            ? reason.message
            : "Publication could not be confirmed. Preview kept; retry to confirm.",
        );
    } finally {
      locked.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }
  return (
    <section className="admin-page admin-monitoring">
      <header className="admin-page-heading">
        <div>
          <h1>Monitoring data</h1>
          <p>Review source observations, then publish the shared update.</p>
        </div>
        <button
          onClick={() => setRevision((value) => value + 1)}
          disabled={!!busy || loading}
          aria-label="Reload published data"
        >
          <RefreshCw size={18} />
        </button>
      </header>
      <div className="admin-content am-workspace">
        <div className="am-tabs" role="group" aria-label="Monitoring dataset">
          {(["water", "rainfall", "pps"] as const).map((value) => {
            const Icon =
              value === "water"
                ? Waves
                : value === "rainfall"
                  ? CloudRain
                  : House;
            return (
              <button
                key={value}
                aria-pressed={kind === value}
                disabled={!!busy}
                onClick={() => {
                  setKind(value);
                  setQuery("");
                  setSearchText("");
                  setArea("");
                  setError("");
                  setMessage("");
                }}
              >
                <Icon size={19} />
                {titles[value]}
              </button>
            );
          })}
        </div>
        {loading && <p role="status">Loading published data…</p>}
        {error && !confirm && (
          <div className="am-error" role="alert">
            {error}
            {errorAction === "load" ? (
              <button onClick={() => setRevision((value) => value + 1)}>
                Retry connection
              </button>
            ) : (
              <button
                disabled={!!busy || wait > 0}
                onClick={() => void prepare()}
              >
                Try again
              </button>
            )}
          </div>
        )}
        {message && (
          <p className="am-success" role="status">
            <CheckCircle2 size={20} />
            {message}
          </p>
        )}
        <section className="am-snapshot" aria-label="Snapshot preview">
          <header>
            <div className="am-snapshot-title">
              {(showingDraft || !published) && (
                <span className="am-eyebrow">
                  {showingDraft ? "Unpublished preview" : "No publication yet"}
                </span>
              )}
              <h2>{titles[kind]}</h2>
              <p>
                {showingDraft
                  ? `Prepared ${date(draft.preparedAt)}`
                  : published
                    ? `Published ${date(published.publishedAt)}`
                    : "Saved observations remain available until an Admin publishes."}
              </p>
            </div>
            <div className="am-header-tools">
              {draft && (
                <div className="am-view" role="group" aria-label="Snapshot view">
                  <button
                    aria-pressed={showingDraft}
                    onClick={() => setPreview(true)}
                  >
                    Preview
                  </button>
                  <button
                    aria-pressed={!showingDraft}
                    onClick={() => setPreview(false)}
                  >
                    Published
                  </button>
                </div>
              )}
              {draft && (
                <>
                  <button
                    className="am-primary am-publish-action"
                    type="button"
                    disabled={!!busy || !showingDraft}
                    aria-describedby="monitoring-publish-guidance"
                    onClick={() => setConfirm(true)}
                  >
                    Publish preview
                  </button>
                  <span
                    id="monitoring-publish-guidance"
                    className="admin-visually-hidden"
                  >
                    Publishing shares this snapshot with users and checks
                    nearby notification thresholds. Older observations retain
                    their original dates.
                  </span>
                </>
              )}
              <div className="am-filters">
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    setQuery(searchText);
                  }}
                >
                  <label htmlFor="monitoring-search">Search</label>
                  <div className="am-search-controls">
                    <input
                      id="monitoring-search"
                      type="search"
                      aria-label="Filter stations"
                      placeholder="Station or area"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                    />
                    <button type="submit" aria-label="Search monitoring data">
                      <Search size={18} aria-hidden="true" />
                    </button>
                  </div>
                </form>
                <button
                  className="am-primary"
                  disabled={!uid || !!busy || loading || wait > 0}
                  onClick={() => void prepare()}
                >
                  <RefreshCw
                    size={18}
                    className={busy === "capture" ? "am-spin" : ""}
                  />
                  {busy === "capture"
                    ? "Preparing preview…"
                    : wait > 0
                      ? `Refresh in ${wait}s`
                      : "Refresh from source"}
                </button>
              </div>
            </div>
          </header>
          <div className="am-districts" role="group" aria-label="Filter monitoring district">
            {["", ...areas].map(value => (
              <button key={value} type="button" aria-pressed={area === value} onClick={() => setArea(value)}>
                <span>{value || "All areas"}</span>{" "}
                <span className="am-district-count">{value ? records.filter(item => item.area === value).length : records.length}</span>
              </button>
            ))}
          </div>
          <div
            className="am-list"
            role="region"
            aria-label={`${titles[kind]} station data`}
            tabIndex={0}
          >
            <div className="am-list-head" aria-hidden="true">
              <span>Station / centre</span>
              <span>Area</span>
              <span>Reading</span>
              <span>Status</span>
              <span>Observed</span>
            </div>
            {visible.length ? (
              visible.map((item) => (
                <article key={item.id} className="am-row">
                  <strong>{item.name}</strong>
                  <span>{item.area}</span>
                  <b>{item.reading}</b>
                  <span className="am-status" data-tone={item.tone}>
                    {item.status}
                  </span>
                  <time>{date(item.at)}</time>
                </article>
              ))
            ) : (
              <p className="am-empty">
                {query || area
                  ? "No matching stations."
                  : kind === "pps"
                    ? "No Shelter listed in this snapshot."
                    : "No readings available."}
              </p>
            )}
          </div>
        </section>
      </div>
      {confirm && draft && (
        <Dialog
          title="Publish shared update?"
          initialFocus={cancel}
          onClose={() => {
            if (!busy) setConfirm(false);
          }}
        >
          <div className="am-confirm">
            <p>
              {records.length}{" "}
              {kind === "pps" ? "PPS records" : "station records"} will be
              shared with users. Eligible notifications will be checked and
              queued. Older observations retain their original dates.
            </p>
            {error && <p role="alert">{error}</p>}
            <div>
              <button
                ref={cancel}
                disabled={!!busy}
                onClick={() => setConfirm(false)}
              >
                Cancel
              </button>
              <button
                className="am-primary"
                disabled={!!busy}
                aria-busy={busy === "publish"}
                onClick={() => void publish()}
              >
                {busy === "publish" ? "Publishing…" : "Confirm publish"}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
