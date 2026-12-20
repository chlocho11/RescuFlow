/** Recover stale lazy map chunks after a Hosting release, without reloading SOS forms. */
export function installMapAssetRecovery(reload = () => window.location.reload()) {
 let recovering = false;
 const recover = (event: Event) => {
  if (recovering || !/^\/(?:volunteer\/)?map\/?$/.test(window.location.pathname) || !navigator.onLine) return;
  try {
   const key = "rescuflow:map-asset-reload", previous = sessionStorage.getItem(key), now = Date.now();
   if (previous !== null && now - Number(previous) < 60000) return;
   sessionStorage.setItem(key, String(now));
  } catch { return; } // Without storage a reload cannot be safely bounded.
  recovering = true;
  event.preventDefault();
  reload(); // Keep the selected area and layer query parameters.
 };
 window.addEventListener("vite:preloadError", recover);
 return () => window.removeEventListener("vite:preloadError", recover);
}
