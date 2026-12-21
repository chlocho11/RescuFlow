export const RESCUE_LOCATION_STALE_AFTER_MS = 5 * 60_000;
export const RESCUE_LOCATION_EXPIRES_AFTER_MS = 60 * 60_000;

export type ObservedRescueLocation = { observed_at: string };

export function rescueLocationAge(
  fix: ObservedRescueLocation,
  now: number,
) {
  return Math.max(0, now - Date.parse(fix.observed_at));
}

export function rescueLocationIsStale(
  fix: ObservedRescueLocation,
  now: number,
) {
  return rescueLocationAge(fix, now) >= RESCUE_LOCATION_STALE_AFTER_MS;
}

export function rescueLocationIsExpired(
  fix: ObservedRescueLocation,
  now: number,
) {
  return rescueLocationAge(fix, now) >= RESCUE_LOCATION_EXPIRES_AFTER_MS;
}
