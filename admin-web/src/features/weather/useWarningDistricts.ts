import { useEffect, useState } from "react";
import boundaries from "./metDistrictBoundaries.json";
import { homeAreas, type HomeArea } from "../../../../user-web/src/pages/citizen/homeAreas";
import { loadOfficialWarningCache, selectOfficialWeatherWarnings } from "../../../../user-web/src/pages/citizen/officialWeatherWarnings";

const districtPolygons = new Map(boundaries.features.map((feature) => [feature.properties.district, feature.geometry.coordinates.map((polygon) => polygon.map((ring) => ring.map(([lng, lat]) => ({ lat, lng }))))]));
const representatives = new Map<string, HomeArea>();
for (const area of Object.keys(homeAreas) as HomeArea[]) {
    const district = area === "Kuala Lumpur" ? area : homeAreas[area].district;
    if (!representatives.has(district)) representatives.set(district, area);
}
function activeDistricts(payload: unknown, now: number): string[] {
  return boundaries.features.flatMap((feature) => {
    const area = representatives.get(feature.properties.district);
    if (!area) return [];
    const feed = selectOfficialWeatherWarnings(payload, area, now);
    if (feed.status !== "ready" || !feed.entries.length) return [];
    return [feature.properties.district];
  });
}
export function warningDistrictPolygons(payload: unknown, now: number): google.maps.LatLngLiteral[][][] {
  return activeDistricts(payload, now).flatMap((district) => districtPolygons.get(district) ?? []);
}

export function useWarningDistricts(enabled: boolean) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "unavailable"; districts: string; fetchedAt?: string; latestIssue?: string; earliestExpiry?: string }>({ status: "loading", districts: "" });
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let payload: unknown = null;
    let loading = false;
    const update = () => {
      const feed = selectOfficialWeatherWarnings(payload, "Subang Jaya", Date.now());
      const complete = Array.isArray(payload) && payload.length === 1 && Array.isArray(payload[0]?.selangor_warnings);
      const status = complete && feed.status === "ready" ? "ready" : "unavailable";
      const districts = status === "ready" ? activeDistricts(payload, Date.now()).join("|") : "";
      const warnings = status === "ready" ? [...representatives.values()].flatMap((area) => selectOfficialWeatherWarnings(payload, area, Date.now()).entries) : [];
      const latestIssue = warnings.map((item) => item.issuedAt).sort().at(-1);
      const earliestExpiry = warnings.map((item) => item.validTo).sort()[0];
      setState((previous) => previous.status === status && previous.districts === districts && previous.fetchedAt === feed.fetchedAt && previous.latestIssue === latestIssue && previous.earliestExpiry === earliestExpiry ? previous : { status, districts, fetchedAt: feed.fetchedAt, latestIssue, earliestExpiry });
    };
    const refresh = () => {
      if (loading || controller.signal.aborted || document.visibilityState === "hidden") return;
      loading = true;
      void loadOfficialWarningCache(controller.signal).then((data) => { if (!controller.signal.aborted) { payload = data; update(); } }).catch(() => { if (!controller.signal.aborted) { payload = null; update(); } }).finally(() => { loading = false; });
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    const clock = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => { controller.abort(); window.clearInterval(timer); window.clearInterval(clock); document.removeEventListener("visibilitychange", refresh); window.removeEventListener("online", refresh); };
  }, [enabled]);
  return state;
}
export function districtPolygonsFor(districts: string) {
  return districts ? districts.split("|").flatMap((district) => districtPolygons.get(district) ?? []) : [];
}
