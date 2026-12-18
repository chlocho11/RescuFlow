self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

const notificationUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function safeNotificationPath(path) {
  if (typeof path !== "string" || path.length > 400 || /[\\#\s]/.test(path) || path.includes("..") || path.startsWith("//")) return false;
  if (["/alerts", "/track", "/volunteer/alerts", "/volunteer/missions", "/admin/sos", "/admin/alerts", "track"].includes(path)) return true;
  if (/^\/(?:volunteer\/)?chat\/[0-9a-f-]+$/i.test(path) || /^\/admin\/sos\/[0-9a-f-]+$/i.test(path)) return notificationUuid.test(path.split("/").pop());
  if (path.startsWith("/volunteer/missions?")) {
    const query = new URLSearchParams(path.split("?")[1]);
    return [...query.keys()].length === 2 && query.getAll("case").length === 1 && query.getAll("tab").length === 1 &&
      notificationUuid.test(query.get("case") || "") && ["active", "available"].includes(query.get("tab"));
  }
  if (/^\/?(?:(?:volunteer|admin)\/)?alerts\?/.test(path)) {
    const query = new URLSearchParams(path.split("?")[1]);
    const area = query.get("area");
    return [...query.keys()].length === 1 && query.getAll("area").length === 1 && typeof area === "string" &&
      area.trim().length > 0 && area.length <= 100 && !/[\u0000-\u001f\u007f]/.test(area);
  }
  return false;
}

self.addEventListener("push", event => {
  let message;
  try {
    message = event.data?.json();
  } catch {
    return;
  }
  if (typeof message?.body !== "string") return;
  if (message.expiresAt && (!Number.isFinite(Date.parse(message.expiresAt)) || Date.parse(message.expiresAt) <= Date.now())) return;
  if (message.version !== undefined) {
    if (message.version !== 1 || !notificationUuid.test(message.id || "") ||
      !["chat", "mission", "admin_review", "monitoring_water", "monitoring_rainfall", "pps", "flood_risk", "rain_forecast"].includes(message.kind) ||
      typeof message.title !== "string" || !message.title.trim() || message.title.length > 120 ||
      !message.body.trim() || message.body.length > 500 || typeof message.expiresAt !== "string" ||
      !Number.isFinite(Date.parse(message.expiresAt)) || Date.parse(message.expiresAt) <= Date.now() ||
      (message.severity !== undefined && !["warning", "danger"].includes(message.severity)) ||
      message.tag !== `rescuflow-event-${message.id}` || typeof message.path !== "string" || !message.path.startsWith("/") || !safeNotificationPath(message.path) ||
      (["pps","flood_risk","rain_forecast"].includes(message.kind) && !["/alerts", "/volunteer/alerts", "/admin/alerts"].includes(message.path))) return;
    event.waitUntil(self.registration.showNotification(message.title, {
      body: message.body, tag: message.tag, data: { path: message.path },
    }));
    return;
  }
  if (message.kind !== undefined && message.kind !== "weather") return;
  const weather = message.kind === "weather";
  if (weather && (typeof message.area !== "string" || !message.area.trim() || message.area.length > 100 ||
    /[\u0000-\u001f\u007f]/.test(message.area) ||
    (message.role !== undefined && !["citizen", "volunteer", "admin"].includes(message.role)) ||
    (message.expiresAt && (!Number.isFinite(Date.parse(message.expiresAt)) || Date.parse(message.expiresAt) <= Date.now())))) return;
  const prefix = message.role === "volunteer" ? "volunteer/" : message.role === "admin" ? "admin/" : "";
  const path = weather ? `${prefix}alerts?area=${encodeURIComponent(message.area)}` : "track";
  event.waitUntil(self.registration.showNotification(weather ? "RescuFlow weather warning" : "RescuFlow SOS update", {
    body: message.body,
    tag: message.tag,
    data: { path },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const requested = event.notification.data?.path;
  const path = safeNotificationPath(requested) ? requested : "track";
  // Root at the app origin, including when the worker was installed by Admin.
  const track = new URL(path.startsWith("/") ? path : `/${path}`, self.registration.scope).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const current = windows.find(client => client.url === track);
    if (current) await current.focus();
    else await self.clients.openWindow(track);
  })());
});
