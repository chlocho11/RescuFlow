// UI component for App Notification Views.
import {
  Bell,
  MessageCircle,
  Siren,
  Waves,
  CloudRain,
  House,
} from "lucide-react";
import { Link } from "react-router";
import { InAppNotice } from "../../components/InAppNotice";
import { notificationTime } from "../../pages/citizen/notificationData";
import {
  groupedMonitoringNotification,
  monitoringNotification,
  useAppNotifications,
} from "./AppNotifications";
import {
  notificationDestination,
  type AppNotificationRole,
} from "./appNotificationData";
import "./AppNotifications.css";
// Handles route for this feature.
const route = (path: string, role: AppNotificationRole) =>
  role === "admin" ? path.replace(/^\/admin(?=\/|$)/, "") || "/" : path;
// Handles App Notification Notice for this feature.
export function AppNotificationNotice({
  role,
  monitoringEnabled = true,
}: {
  role: AppNotificationRole;
  monitoringEnabled?: boolean;
}) {
  const feed = useAppNotifications();
  const item = feed.notice;
  if (
    !item ||
    (!monitoringEnabled &&
      (monitoringNotification(item) || item.kind === "pps"))
  )
    return null;
  return (
    <InAppNotice
      key={item.id}
      label="New notification"
      closeLabel="Dismiss notification"
      title={item.title}
      onDismiss={feed.dismiss}
    >
      {groupedMonitoringNotification(item) && <p>{item.body}</p>}
      <Link
        to={route(notificationDestination(item, role), role)}
        onClick={() => {
          if (item.kind !== "chat") void feed.markRead([item.id]);
          feed.dismiss();
        }}
      >
        View {item.kind === "chat" ? "message" : "update"}
      </Link>
    </InAppNotice>
  );
}
// Handles App Notification Feed for this feature.
export function AppNotificationFeed({
  role,
  includeMonitoring = false,
}: {
  role: AppNotificationRole;
  includeMonitoring?: boolean;
}) {
  const feed = useAppNotifications();
  const items = feed.records.filter(
    (item) =>
      includeMonitoring ||
      groupedMonitoringNotification(item) ||
      !monitoringNotification(item),
  );
  if (feed.status === "unavailable")
    return (
      <section className="app-alert-state" role="status">
        Activity unavailable. <button onClick={feed.reload}>Retry</button>
      </section>
    );
  if (feed.status === "loading")
    return (
      <p className="app-alert-state" role="status">
        Loading activity…
      </p>
    );
  if (!items.length) return null;
  return (
    <section className="app-alert-group" aria-label="Messages and activity">
      <header>
        <h2>Messages &amp; activity</h2>
        {items.some((item) => !item.read) && (
          <button
            onClick={() =>
              void feed.markRead(
                items.filter((item) => !item.read).map((item) => item.id),
              )
            }
          >
            Mark read
          </button>
        )}
      </header>
      {feed.error && <p role="status">{feed.error}</p>}
      <ul>
        {items.map((item) => {
          const Icon =
            item.kind === "chat"
              ? MessageCircle
              : item.kind === "monitoring_water"
                ? Waves
                : item.kind === "monitoring_rainfall"
                  ? CloudRain
                  : item.kind === "pps"
                    ? House
                    : item.kind === "admin_review"
                      ? Siren
                      : Bell;
          return (
            <li key={item.id}>
              <Link
                data-unread={!item.read}
                data-severity={item.severity}
                to={route(notificationDestination(item, role), role)}
                onClick={() => {
                  if (item.kind !== "chat") void feed.markRead([item.id]);
                }}
              >
                <span className="app-alert-icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="app-alert-copy">
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                  <time dateTime={item.at}>{notificationTime(item.at)}</time>
                </span>
                {!item.read && (
                  <span className="app-alert-dot" aria-label="Unread" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
