// UI component for Monitoring Alert Views.
import { useEffect, useState } from "react";
import {
  ChevronRight,
  OctagonAlert,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import { Link, useLocation } from "react-router";
import { InAppNotice } from "../../components/InAppNotice";
import { mapDestination, navigationOrigin } from "../../app/navigation";
import { notificationTime } from "../../pages/citizen/notificationData";
import { useMonitoringAlerts } from "./MonitoringAlertsProvider";
import type { MonitoringAlert } from "./monitoringAlerts";
import "./MonitoringAlerts.css";

// Handles title for this feature.

function title(item: MonitoringAlert) {
  return `${item.kind === "water" ? "Water level" : "Rainfall"} · ${item.severity === "danger" ? "Danger" : "Warning"}`;
}
// Handles distance for this feature.
function distance(item: MonitoringAlert) {
  return `≈ ${item.distanceKm.toFixed(1)} km from ${item.area}`;
}
// Handles value for this feature.
function value(item: MonitoringAlert) {
  return item.kind === "water"
    ? `${item.value.toFixed(2)} m · gauge level`
    : `${item.value.toFixed(1)} mm · 1 hour`;
}
// Handles Severity Icon for this feature.
function SeverityIcon({ severity }: { severity: MonitoringAlert["severity"] }) {
  const Icon = severity === "danger" ? OctagonAlert : TriangleAlert;
  return (
    <span
      className="monitoring-alert-icon"
      data-severity={severity}
      role="img"
      aria-label={severity === "danger" ? "Danger" : "Warning"}
    >
      <Icon size={25} aria-hidden="true" />
    </span>
  );
}

// Handles Monitoring Alerts for this feature.
export function MonitoringAlerts() {
  const feed = useMonitoringAlerts();
  const location = useLocation();
  const prefix = location.pathname.startsWith("/volunteer/")
    ? "/volunteer"
    : "";
  const unreadIds = feed.pending.map((item) => item.id).join("\n");
  useEffect(() => {
    if (feed.pending.length)
      feed.acknowledge(feed.pending.map((item) => item.id));
  }, [feed, unreadIds]);
  return (
    <section className="monitoring-alerts" aria-label="Nearby station alerts">
      <header>
        <h2>Nearby station alerts</h2>
        <button
          type="button"
          aria-label="Reload station alerts"
          onClick={feed.reload}
        >
          <RefreshCw size={18} aria-hidden="true" />
        </button>
      </header>
      {feed.loading ? (
        <p role="status">Checking stations…</p>
      ) : (
        <>
          {feed.unavailable && (
            <p className="monitoring-alerts-status" role="status">
              Some station readings are unavailable.
            </p>
          )}
          {!feed.alerts.length && !feed.unavailable && (
            <p className="monitoring-alerts-status">
              No nearby station alerts.
            </p>
          )}
          <ul>
            {feed.alerts.map((item) => (
              <li key={item.id}>
                <Link
                  className="monitoring-alert-card"
                  data-severity={item.severity}
                  to={`${prefix}${mapDestination(feed.area, item.kind === "water" ? "station" : "rainfall", item.stationId)}`}
                  state={navigationOrigin(location)}
                >
                  <SeverityIcon severity={item.severity} />
                  <div className="monitoring-alert-copy">
                    <span className="monitoring-alert-title">
                      {title(item)}
                    </span>
                    <h3>{item.stationName}</h3>
                    <strong>{value(item)}</strong>
                    <p>{distance(item)}</p>
                    <small>
                      JPS ·{" "}
                      <time dateTime={item.observedAt}>
                        {notificationTime(item.observedAt)}
                      </time>
                    </small>
                  </div>
                  <ChevronRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// Handles Monitoring Alert Notice for this feature.
export function MonitoringAlertNotice({
  enabled,
  volunteer,
}: {
  enabled: boolean;
  volunteer: boolean;
}) {
  const feed = useMonitoringAlerts();
  return (
    <ScopedNotice key={feed.scope} enabled={enabled} volunteer={volunteer} />
  );
}
// Handles Scoped Notice for this feature.
function ScopedNotice({
  enabled,
  volunteer,
}: {
  enabled: boolean;
  volunteer: boolean;
}) {
  const feed = useMonitoringAlerts();
  const location = useLocation();
  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => {
    if (feed.loading) return;
    setDismissed((previous) => {
      const active = new Set(feed.noticeGroups.map((item) => item.id));
      const kept = previous.filter((id) => active.has(id));
      return kept.length === previous.length ? previous : kept;
    });
  }, [feed.loading, feed.noticeGroups]);
  const unread = new Set(feed.pending.map((item) => item.id));
  const pending = feed.noticeGroups.filter(
    (item) =>
      !dismissed.includes(item.id) &&
      item.alertIds.some((id) => unread.has(id)),
  );
  const alertsPath = volunteer ? "/volunteer/alerts" : "/alerts";
  if (
    !enabled ||
    !feed.clientNotices ||
    location.pathname === alertsPath ||
    location.pathname.startsWith(alertsPath + "/") ||
    !pending.length
  )
    return null;
  const first = pending[0],
    nearest = first.nearest;
  const counts = [
    first.dangerCount ? `${first.dangerCount} at Danger` : "",
    first.warningCount ? `${first.warningCount} at Warning` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="monitoring-alert-notice" data-severity={first.severity}>
      <InAppNotice
        key={first.id}
        urgent={first.severity === "danger"}
        label="Nearby station alert"
        closeLabel="Dismiss station notification"
        title={`${first.kind === "water" ? "Water level" : "Rainfall"} near ${feed.area}`}
        onDismiss={(reason) => {
          const ids = first.alertIds;
          if (reason === "close") feed.acknowledge(ids);
          else
            setDismissed((previous) => [...new Set([...previous, first.id])]);
        }}
      >
        <div className="monitoring-notice-summary">
          <SeverityIcon severity={first.severity} />
          <span>
            {counts}
            <small>
              Nearest: {nearest.stationName} · {distance(nearest)}
            </small>
          </span>
        </div>
        <Link
          to={alertsPath}
          state={navigationOrigin(location)}
          onClick={() => feed.acknowledge(first.alertIds)}
        >
          View alerts
        </Link>
      </InAppNotice>
    </div>
  );
}
