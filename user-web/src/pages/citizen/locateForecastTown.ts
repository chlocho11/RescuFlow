// Logic and data helpers for locate Forecast Town.
import { importLibrary } from "@googlemaps/js-api-loader";
import { configureMaps } from "../../components/maps/mapsLoader";
import { homeAreas, type HomeArea } from "./homeAreas";
import { townDistanceKm } from "./nearbyStationReadings";

export type LocatedForecastTown = {
  area: HomeArea;
  point: { lat: number; lng: number };
  accuracy: number;
  observedAt: string;
};
// Handles normalize for this feature.
const normalize = (value: string) =>
  value.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ").trim();
const aliases: Partial<Record<HomeArea, string[]>> = {
  "Bandar Baru Lembah Selatan": ["Southville City"],
  "Batu 18 Hulu Langat": ["Batu Lapan Belas"],
  "Kuala Kubu Baharu": ["Kuala Kubu Bharu", "KKB"],
  "Kuala Lumpur": ["KL"],
  "Pelabuhan Klang": ["Port Klang"],
  "Selayang Baru": ["Bandar Baru Selayang"],
  "Tanjung Karang": ["Tanjong Karang"],
  "Hulu Langat": ["Ulu Langat"],
  Sekinchan: ["Sekichan"],
};
const towns = Object.keys(homeAreas) as HomeArea[];

// Handles matched Town for this feature.

function matchedTown(
  results: google.maps.GeocoderResult[],
  point: LocatedForecastTown["point"],
): HomeArea {
  const supported = results.filter((result) => {
    const country = result.address_components?.find((component) =>
      component.types.includes("country"),
    );
    const state = result.address_components?.find((component) =>
      component.types.includes("administrative_area_level_1"),
    );
    return (
      country?.short_name.toUpperCase() === "MY" &&
      state &&
      [
        "selangor",
        "kuala lumpur",
        "wilayah persekutuan kuala lumpur",
        "federal territory of kuala lumpur",
        "w p kuala lumpur",
        "wp kuala lumpur",
      ].includes(normalize(state.long_name))
    );
  });
  if (!supported.length)
    throw new Error(
      "Current location is outside supported Selangor and Kuala Lumpur towns. Choose a town manually.",
    );
  for (const type of [
    "locality",
    "sublocality_level_1",
    "sublocality_level_2",
    "sublocality",
  ]) {
    const candidates = new Set<HomeArea>();
    for (const result of supported) {
      const state = normalize(
        result.address_components.find((component) =>
          component.types.includes("administrative_area_level_1"),
        )!.long_name,
      );
      for (const component of result.address_components.filter((component) =>
        component.types.includes(type),
      )) {
        const value = normalize(component.long_name);
        const town = towns.find(
          (area) =>
            normalize(area) === value ||
            aliases[area]?.some((alias) => normalize(alias) === value),
        );
        if (!town) continue;
        if ((state === "selangor") === (town === "Kuala Lumpur")) continue;
        if (townDistanceKm(point, homeAreas[town]) <= 25) candidates.add(town);
      }
    }
    if (candidates.size === 1) return [...candidates][0];
    if (candidates.size > 1) break;
  }
  throw new Error(
    "Your position could not be matched reliably to a supported town. Choose a town manually.",
  );
}

/** Explicit foreground action only. Does not persist coordinates or select a town. */
// Handles locate Forecast Town for this feature.
export function locateForecastTown(
  signal: AbortSignal,
): Promise<LocatedForecastTown> {
  return new Promise((resolve, reject) => {
    let finished = false;
    // Handles finish for this feature.
    const finish = (issue?: Error, result?: LocatedForecastTown) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      if (issue) reject(issue);
      else resolve(result!);
    };
    // Handles abort for this feature.
    const abort = () => finish(new Error("Location request cancelled."));
    const timer = window.setTimeout(
      () =>
        finish(
          new Error(
            "Location lookup timed out. Try again or choose a town manually.",
          ),
        ),
      20000,
    );
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    if (!navigator.geolocation) {
      finish(
        new Error(
          "Location is unavailable in this browser. Choose a town manually.",
        ),
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (finished || signal.aborted) return;
        const { latitude: lat, longitude: lng, accuracy } = position.coords;
        const now = Date.now();
        if (
          ![lat, lng, accuracy, position.timestamp].every(Number.isFinite) ||
          Math.abs(lat) > 90 ||
          Math.abs(lng) > 180 ||
          accuracy <= 0 ||
          accuracy > 2000 ||
          position.timestamp > now + 5000 ||
          now - position.timestamp > 120000
        ) {
          finish(
            new Error(
              "Your location reading is old or not accurate enough. Try again or choose a town manually.",
            ),
          );
          return;
        }
        const point = { lat, lng };
        void (async () => {
          try {
            configureMaps();
            const { Geocoder } = (await importLibrary(
              "geocoding",
            )) as google.maps.GeocodingLibrary;
            if (finished || signal.aborted) return;
            const { results } = await new Geocoder().geocode({
              location: point,
            });
            if (finished || signal.aborted) return;
            let area: HomeArea;
            try {
              area = matchedTown(results, point);
            } catch (issue) {
              finish(issue as Error);
              return;
            }
            finish(undefined, {
              area,
              point,
              accuracy,
              observedAt: new Date(position.timestamp).toISOString(),
            });
          } catch (issue) {
            const description =
              issue && typeof issue === "object" && "code" in issue
                ? String(issue.code)
                : issue instanceof Error
                  ? issue.message
                  : "";
            const code = [
              "REQUEST_DENIED",
              "OVER_QUERY_LIMIT",
              "OVER_DAILY_LIMIT",
              "ZERO_RESULTS",
            ].find((value) => description.includes(value));
            // Only a whitelisted status is logged, never the point or provider response.
            if (code) console.warn(`Town lookup failed: ${code}`);
            const message =
              code === "REQUEST_DENIED"
                ? "Google town lookup is blocked. Choose a town manually."
                : code === "OVER_QUERY_LIMIT" || code === "OVER_DAILY_LIMIT"
                  ? "Google town lookup quota is unavailable. Try later or choose a town manually."
                  : code === "ZERO_RESULTS"
                    ? "Your position could not be matched to a supported town. Choose a town manually."
                    : "Town lookup is unavailable. Try again or choose a town manually.";
            finish(new Error(message));
          }
        })();
      },
      (issue) =>
        finish(
          new Error(
            issue.code === 1
              ? "Location permission denied. Choose a town manually."
              : "Location timed out or is unavailable. Try again or choose a town manually.",
          ),
        ),
      { timeout: 10000, maximumAge: 0, enableHighAccuracy: true },
    );
  });
}
