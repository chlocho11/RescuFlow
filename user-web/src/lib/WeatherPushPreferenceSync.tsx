// UI component for Weather Push Preference Sync.
import { useEffect, useRef } from "react";
import type { HomeArea } from "../pages/citizen/homeAreas";
import { syncCitizenWeatherArea } from "./citizenPush";
import {
  publishWeatherSyncState,
  type WeatherSyncState,
} from "./weatherPreferenceSyncState";

// Registration/permission stays in Settings. This only updates an existing
// permitted device's selected town and never prompts for permission on navigation.
// Handles Weather Push Preference Sync for this feature.
export function WeatherPushPreferenceSync({
  uid,
  area,
}: {
  uid?: string;
  area: HomeArea;
}) {
  const confirmed = useRef<{ uid: string; area: HomeArea } | undefined>(
    undefined,
  );
  useEffect(() => {
    if (!uid) {
      confirmed.current = undefined;
      publishWeatherSyncState();
      return;
    }
    let active = true,
      pending = false;
    let version = 0,
      retryQueued = false;
    let timeout: number | undefined;
    let cancelWaiting: (() => void) | undefined;
    // Handles publish for this feature.
    function publish(status: WeatherSyncState["status"]) {
      if (!active) return;
      const lastConfirmed = confirmed.current;
      publishWeatherSyncState({
        uid: uid!,
        area,
        status,
        ...(status !== "disabled" && lastConfirmed && lastConfirmed.uid === uid
          ? { confirmedArea: lastConfirmed.area }
          : {}),
      });
    }
    // Handles sync for this feature.
    async function sync() {
      if (!active || pending || !uid) return;
      if (!navigator.onLine) {
        publish("failed");
        return;
      }
      pending = true;
      const attempt = ++version;
      publish("saving");
      try {
        const bounded = new Promise<never>((_, reject) => {
          cancelWaiting = () =>
            reject(new Error("Weather preference read cancelled."));
          timeout = window.setTimeout(cancelWaiting, 10_000);
        });
        // The command owns serialization and its RPC timeout. A late resolution
        // cannot publish success after this UI attempt timed out or was replaced.
        const saved = await Promise.race([
          syncCitizenWeatherArea(uid, area),
          bounded,
        ]);
        if (!active || attempt !== version) return;
        if (saved) confirmed.current = { uid, area };
        publish(saved ? "saved" : "disabled");
      } catch {
        if (attempt === version) publish("failed");
      } finally {
        window.clearTimeout(timeout);
        cancelWaiting = undefined;
        pending = false;
        if (active && retryQueued) {
          retryQueued = false;
          void sync();
        }
      }
    }
    void sync();
    // Handles resume for this feature.
    const resume = () => {
      if (!document.hidden) void sync();
    };
    // Handles retry for this feature.
    const retry = () => {
      if (document.hidden || !active) return;
      if (pending) {
        version++;
        retryQueued = true;
        cancelWaiting?.();
      } else void sync();
    };
    // Handles disabled for this feature.
    const disabled = (event: Event) => {
      if ((event as CustomEvent<{ uid: string }>).detail?.uid !== uid) return;
      version++;
      retryQueued = false;
      confirmed.current = undefined;
      cancelWaiting?.();
      publish("disabled");
    };
    const interval = window.setInterval(resume, 60000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("rescuflow:push-enabled", retry);
    window.addEventListener("online", resume);
    window.addEventListener("rescuflow:weather-preference-retry", retry);
    window.addEventListener("rescuflow:push-disabled", disabled);
    return () => {
      active = false;
      cancelWaiting?.();
      window.clearTimeout(timeout);
      window.clearInterval(interval);
      publishWeatherSyncState();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("rescuflow:push-enabled", retry);
      window.removeEventListener("online", resume);
      window.removeEventListener("rescuflow:weather-preference-retry", retry);
      window.removeEventListener("rescuflow:push-disabled", disabled);
    };
  }, [uid, area]);
  return null;
}
