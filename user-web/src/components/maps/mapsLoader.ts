import { setOptions } from "@googlemaps/js-api-loader";
let configured = false;
export function configureMaps() {
  if (configured) return;
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  if (!key) throw new Error("Google Maps is not configured.");
  setOptions({ key, v: "weekly" });
  configured = true;
}
