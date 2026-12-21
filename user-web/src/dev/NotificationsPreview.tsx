// UI component for Notifications Preview.
import { selectedForecastArea } from "../pages/citizen/selectedForecastArea";
import { useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Bell, Plus } from "lucide-react";
import {
  AppNotificationsProvider,
  useAppNotifications,
} from "../features/shared-notifications/AppNotifications";
import {
  AppNotificationFeed,
  AppNotificationNotice,
} from "../features/shared-notifications/AppNotificationViews";
import type {
  AppNotification,
  AppNotificationRole,
  AppNotificationSource,
} from "../features/shared-notifications/appNotificationData";
const ref = "80000000-0000-4000-8000-000000000002";
// Handles Notifications Preview for this feature.
export function NotificationsPreview() {
  const [params] = useSearchParams();
  const role: AppNotificationRole =
    params.get("role") === "admin"
      ? "admin"
      : params.get("role") === "volunteer"
        ? "volunteer"
        : "citizen";
  const [initial] = useState<AppNotification[]>(() => [
    ...(role !== "admin"
      ? [
          {
            id: "80000000-0000-4000-8000-000000000003",
            reference: ref,
            kind: "chat" as const,
            area: null,
            severity: null,
            title: "New rescue message",
            body: "Open your rescue conversation.",
            details: { recipientRole: role },
            at: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 1800000).toISOString(),
            read: false,
          },
        ]
      : []),
    ...(role === "admin"
      ? [
          {
            id: "80000000-0000-4000-8000-000000000004",
            reference: ref,
            kind: "admin_review" as const,
            area: null,
            severity: null,
            title: "SOS awaiting review",
            body: "A new request is ready for review.",
            details: {},
            at: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 1800000).toISOString(),
            read: false,
          },
        ]
      : []),
  ]);
  const rows = useRef(initial);
  const [source] = useState<AppNotificationSource>(() => ({
    async load() {
      return { status: "ready", records: [...rows.current] };
    },
    async markRead(_uid, ids) {
      rows.current = rows.current.map((item) =>
        ids.includes(item.id) ? { ...item, read: true } : item,
      );
    },
  }));
  return (
    <AppNotificationsProvider
      key={role}
      uid={`preview-${role}`}
      role={role}
      source={source}
    >
      <PreviewContents
        role={role}
        weather={(kind) => {
          const area = selectedForecastArea(null);
          rows.current = [{
            id: crypto.randomUUID(), reference: null, kind, area,
            severity: kind === "flood_risk" ? "danger" : "warning",
            title: kind === "flood_risk" ? "High flood risk" : "High chance of rain",
            body: kind === "flood_risk" ? `High flood risk detected near ${area} · 3.2 km from town centre` : `${area} · Up to 85% chance of rain, 4–6 pm MYT`,
            details: { pushEligible: true }, at: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 600000).toISOString(), read: false,
          }, ...rows.current];
        }}
        add={() => {
          rows.current = [
            {
              ...rows.current[0],
              id: crypto.randomUUID(),
              read: false,
              at: new Date().toISOString(),
            },
            ...rows.current,
          ];
        }}
        group={() => {
          rows.current = [
            {
              id: crypto.randomUUID(),
              reference: null,
              kind: "monitoring_water",
              area: "Klang",
              severity: "danger",
              title: "Water level near Klang",
              body: "1 at Danger / 2 at Warning. Nearest affected station: 1.2 km from Klang.",
              details: {
                grouped: true,
                pushEligible: true,
                warningCount: 2,
                dangerCount: 1,
                totalCount: 3,
              },
              at: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 1800000).toISOString(),
              read: false,
            },
            ...rows.current,
          ];
        }}
      />
    </AppNotificationsProvider>
  );
}
// Handles Preview Contents for this feature.
function PreviewContents({
  role,
  add,
  group,
  weather,
}: {
  role: AppNotificationRole;
  add(): void;
  group(): void;
  weather(kind: "flood_risk" | "rain_forecast"): void;
}) {
  const feed = useAppNotifications();
  return (
    <div className="rf-app">
      <main className="rf-main" style={{ padding: "24px 20px" }}>
        <p>Controlled preview · {role} · no real messages</p>
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h1>Alerts</h1>
          <span aria-label={`${feed.unread} unread`}>
            <Bell size={22} /> {feed.unread}
          </span>
        </header>
        <button
          className="rf-button"
          onClick={() => {
            add();
            feed.reload();
          }}
        >
          <Plus size={18} aria-hidden="true" /> Simulate{" "}
          {role === "admin" ? "SOS update" : "incoming message"}
        </button>
        <button
          className="rf-button"
          onClick={() => {
            group();
            feed.reload();
          }}
        >
          Simulate grouped water update
        </button>
        <button className="rf-button" onClick={() => { weather("flood_risk"); feed.reload(); }}>Simulate risk alert</button>
        <button className="rf-button" onClick={() => { weather("rain_forecast"); feed.reload(); }}>Simulate forecast alert</button>
        <AppNotificationFeed role={role} includeMonitoring />
      </main>
      <div className="rf-in-app-notices">
        <AppNotificationNotice role={role} />
      </div>
    </div>
  );
}
