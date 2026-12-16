// Logic and data helpers for flash Flood Forecast.
import { useEffect, useState } from "react";

export type FlashFloodZone = {
  id: string;
  likelihood: "Likely" | "Highly likely";
  expiresAt: string;
  polygons: google.maps.LatLngLiteral[][][];
};

// Handles active Flash Flood Zones for this feature.
export function activeFlashFloodZones(zones: FlashFloodZone[], now: number) {
  return zones.filter((zone) => Date.parse(zone.expiresAt) > now);
}

// Handles parse Flash Flood Zone for this feature.
export function parseFlashFloodZone(
  zone: Omit<FlashFloodZone, "polygons"> & { kml: string },
): FlashFloodZone {
  const document = new DOMParser().parseFromString(zone.kml, "application/xml");
  const polygons = Array.from(
    document.getElementsByTagNameNS("*", "Polygon"),
    (polygon) =>
      Array.from(polygon.getElementsByTagNameNS("*", "coordinates"), (ring) =>
        (ring.textContent ?? "")
          .trim()
          .split(/\s+/)
          .map((tuple) => {
            const [lng, lat] = tuple.split(",").map(Number);
            return { lat, lng };
          }),
      ),
  );
  if (
    !polygons.length ||
    polygons.some(
      (polygon) =>
        !polygon.length ||
        polygon.some(
          (ring) =>
            ring.length < 4 ||
            ring.some(
              ({ lat, lng }) =>
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                Math.abs(lat) > 90 ||
                Math.abs(lng) > 180,
            ),
        ),
    )
  )
    throw new Error("Invalid flash flood geometry");
  return {
    id: zone.id,
    likelihood: zone.likelihood,
    expiresAt: zone.expiresAt,
    polygons,
  };
}

// Handles use Flash Flood Forecast for this feature.
export function useFlashFloodForecast(enabled: boolean) {
  const [state, setState] = useState<{
    zones: FlashFloodZone[];
    status: "loading" | "ready" | "unavailable";
  }>({ zones: [], status: "loading" });
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let deadline: ReturnType<typeof setTimeout>;
    let loading = false;
    // Handles load for this feature.
    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const base = import.meta.env.VITE_SUPABASE_URL?.trim();
        if (!base) throw new Error("Missing Supabase URL");
        const response = await fetch(
          new URL("/functions/v1/flash-flood-forecast", base),
          {
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(15000),
            ]),
          },
        );
        if (!response.ok) throw new Error("Flash flood forecast unavailable");
        // Handles all for this feature.
        const all = (await response.json()).map(
          parseFlashFloodZone,
        ) as FlashFloodZone[];
        if (controller.signal.aborted) return;
        clearTimeout(deadline);
        // Handles update for this feature.
        const update = () => {
          const now = Date.now();
          const zones = activeFlashFloodZones(all, now);
          setState({ zones, status: "ready" });
          if (zones.length)
            deadline = setTimeout(
              update,
              Math.min(
                2147483647,
                Math.min(...zones.map((zone) => Date.parse(zone.expiresAt))) -
                  now,
              ),
            );
        };
        update();
      } catch {
        if (!controller.signal.aborted) {
          clearTimeout(deadline);
          setState({ zones: [], status: "unavailable" });
        }
      } finally {
        loading = false;
      }
    };
    void load();
    const poll = setInterval(load, 5 * 60000);
    return () => {
      controller.abort();
      clearTimeout(deadline);
      clearInterval(poll);
    };
  }, [enabled]);
  return {
    ...state,
    zones: enabled ? activeFlashFloodZones(state.zones, Date.now()) : [],
  };
}
