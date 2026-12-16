// Logic and data helpers for location Lookup.
import { importLibrary } from "@googlemaps/js-api-loader";
import { configureMaps } from "../../components/maps/mapsLoader";
import { validPoint } from "./sosModel";
import type { RescueLocation, RescuePoint } from "./sosModel";
export type LocationPlace = { address: string; point: RescuePoint };
export interface LocationLookup {
  search(query: string, signal: AbortSignal): Promise<LocationPlace[]>;
  reverse(
    point: RescuePoint,
    signal: AbortSignal,
  ): Promise<LocationPlace | null>;
}
// Google Maps JavaScript Geocoder: https://developers.google.com/maps/documentation/javascript/geocoding
// Handles geocode for this feature.
async function geocode(
  request: google.maps.GeocoderRequest,
  signal: AbortSignal,
): Promise<LocationPlace[]> {
  try {
    if (signal.aborted) return [];
    configureMaps();
    const { Geocoder } = (await importLibrary(
      "geocoding",
    )) as google.maps.GeocodingLibrary;
    if (signal.aborted) return [];
    const { results } = await new Geocoder().geocode(request);
    // The provider RPC cannot be cancelled; never apply its result after cancellation.
    return signal.aborted
      ? []
      : results
          .map((result) => ({
            address: result.formatted_address,
            point: result.geometry.location.toJSON(),
          }))
          .filter((place) => validPoint(place.point));
  } catch (issue) {
    const code = String(
      issue && typeof issue === "object" && "code" in issue
        ? issue.code
        : issue,
    );
    if (code.includes("ZERO_RESULTS")) return [];
    throw new Error(
      "Google address lookup is unavailable. Try again or choose the pin manually.",
    );
  }
}
// Handles google Location Lookup for this feature.
export const googleLocationLookup: LocationLookup = {
  search: (query, signal) => geocode({ address: query, region: "MY" }, signal),
  async reverse(point, signal) {
    return (await geocode({ location: point }, signal))[0] || null;
  },
};
// Handles request Device Location for this feature.
export function requestDeviceLocation(): Promise<RescueLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location is unavailable. You can set it manually."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        if (!validPoint(point)) {
          reject(new Error("Location is unavailable. Choose it manually."));
          return;
        }
        resolve({
          point,
          address: "",
          confirmed: false,
          accuracy: position.coords.accuracy,
          observedAt: new Date(position.timestamp).toISOString(),
        });
      },
      (issue) =>
        reject(
          new Error(
            issue.code === 1
              ? "Location permission denied. You can set it manually."
              : "Location timed out or is unavailable. Try again or choose it manually.",
          ),
        ),
      { timeout: 10000, maximumAge: 0, enableHighAccuracy: true },
    );
  });
}
