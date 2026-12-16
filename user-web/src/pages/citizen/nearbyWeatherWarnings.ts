// Logic and data helpers for nearby Weather Warnings.
import { homeAreas, type HomeArea } from "./homeAreas";
import {
  selectOfficialWeatherWarnings,
  type OfficialWeatherWarning,
} from "./officialWeatherWarnings";
import { nearbyRadiusKm, townDistanceKm } from "./nearbyStationReadings";

export type NearbyWeatherWarning = OfficialWeatherWarning & {
  district: string;
  towns: HomeArea[];
  nearestTown: HomeArea;
  distanceKm: number;
};
// Handles nearby Weather Warnings for this feature.
export function nearbyWeatherWarnings(
  payload: unknown,
  area: HomeArea,
  now: number,
) {
  const base = selectOfficialWeatherWarnings(payload, area, now);
  const grouped = new Map<string, NearbyWeatherWarning>();
  // Handles towns for this feature.
  const towns = (Object.keys(homeAreas) as HomeArea[])
    .map((town) => ({
      town,
      distance: townDistanceKm(homeAreas[area], homeAreas[town]),
    }))
    .filter((item) => item.distance <= nearbyRadiusKm)
    .sort((a, b) => a.distance - b.distance || a.town.localeCompare(b.town));
  for (const { town, distance } of towns) {
    const feed = selectOfficialWeatherWarnings(payload, town, now);
    const district = town === "Kuala Lumpur" ? town : homeAreas[town].district;
    for (const warning of feed.entries) {
      const key = JSON.stringify([warning.id, district]);
      const existing = grouped.get(key);
      if (existing) existing.towns.push(town);
      else
        grouped.set(key, {
          ...warning,
          id: key,
          district,
          towns: [town],
          nearestTown: town,
          distanceKm: distance,
        });
    }
  }
  return {
    status: base.status,
    fetchedAt: base.fetchedAt,
    entries: [...grouped.values()].sort(
      (a, b) => a.distanceKm - b.distanceKm || a.id.localeCompare(b.id),
    ),
  };
}
