// Logic and data helpers for weather Banner Preference.
import { useSyncExternalStore } from "react";

const changed = "rescuflow:weather-banner-preference";
// Handles subscribe for this feature.
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(changed, update);
  };
}

// Handles use Weather Banner Preference for this feature.
export function useWeatherBannerPreference(
  uid: string | undefined,
  volunteer: boolean,
) {
  const key =
    uid &&
    `rescuflow:weather-banners:${volunteer ? "volunteer" : "citizen"}:${uid}`;
  // Handles read for this feature.
  function read() {
    try {
      const value = key && localStorage.getItem(key);
      return value ? value === "on" : !volunteer;
    } catch {
      return !volunteer;
    }
  }
  const enabled = useSyncExternalStore(subscribe, read);
  // Handles save for this feature.
  function save(value: boolean) {
    if (!key) return;
    localStorage.setItem(key, value ? "on" : "off");
    window.dispatchEvent(new Event(changed));
  }
  return { enabled, save };
}
