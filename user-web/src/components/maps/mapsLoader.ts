// Logic and data helpers for maps Loader.
import { setOptions } from "@googlemaps/js-api-loader";
let configured = false;
// Handles configure Maps for this feature.
export function configureMaps() {
  if (configured) return;
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  if (!key) throw new Error("Google Maps is not configured.");
  setOptions({ key, v: "weekly" });
  configured = true;
}

const authListeners = new Set<() => void>();
type MapsWindow = Window & { gm_authFailure?: () => void };
let previousHandler: (() => void) | undefined;
// Handles handle Auth Failure for this feature.
function handleAuthFailure() {
  for (const listener of authListeners) listener();
  previousHandler?.();
}
// Handles listen For Map Auth Failure for this feature.
export function listenForMapAuthFailure(listener: () => void) {
  const host = window as MapsWindow;
  if (!authListeners.size) {
    previousHandler = host.gm_authFailure;
    host.gm_authFailure = handleAuthFailure;
  }
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
    if (!authListeners.size && host.gm_authFailure === handleAuthFailure) {
      host.gm_authFailure = previousHandler;
      previousHandler = undefined;
    }
  };
}
