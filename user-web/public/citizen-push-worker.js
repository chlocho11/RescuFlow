self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("push", event => {
  let message;
  try {
    message = event.data?.json();
  } catch {
    return;
  }
  if (typeof message?.body !== "string") return;
  const weather = message.kind === "weather";
  if (weather && (typeof message.area !== "string" || message.area.length > 100 ||
    (message.expiresAt && (!Number.isFinite(Date.parse(message.expiresAt)) || Date.parse(message.expiresAt) <= Date.now())))) return;
  const path = weather ? `alerts?area=${encodeURIComponent(message.area)}` : "track";
  event.waitUntil(self.registration.showNotification(weather ? "RescuFlow weather warning" : "RescuFlow SOS update", {
    body: message.body,
    tag: message.tag,
    data: { path },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const requested = event.notification.data?.path;
  const path = typeof requested === "string" && /^alerts\?area=[^#]{1,300}$/.test(requested) ? requested : "track";
  const track = new URL(path, self.registration.scope).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const current = windows.find(client => client.url === track);
    if (current) await current.focus();
    else await self.clients.openWindow(track);
  })());
});
