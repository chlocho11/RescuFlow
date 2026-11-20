self.addEventListener("push", event => {
  let message;
  try {
    message = event.data?.json();
  } catch {
    return;
  }
  if (typeof message?.body !== "string") return;
  event.waitUntil(self.registration.showNotification("RescuFlow SOS update", {
    body: message.body,
    tag: message.tag,
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const track = new URL("track", self.registration.scope).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const current = windows.find(client => client.url === track);
    if (current) await current.focus();
    else await self.clients.openWindow(track);
  })());
});
