// Logic and data helpers for route Guidance.
import type { RescuePoint } from "../../pages/citizen/sosModel";

// Handles decode for this feature.

function decode(encoded: string): RescuePoint[] {
  let index = 0;
  let lat = 0;
  let lng = 0;
  const points: RescuePoint[] = [];
  // Handles delta for this feature.
  function delta() {
    let value = 0;
    for (let shift = 0; shift <= 30 && index < encoded.length; shift += 5) {
      const byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) break;
      value += (byte & 31) * 2 ** shift;
      if (byte < 32) return value % 2 ? -(value + 1) / 2 : value / 2;
    }
    throw new Error("Invalid route geometry");
  }
  while (index < encoded.length) {
    lat += delta();
    lng += delta();
    if (Math.abs(lat) > 9_000_000 || Math.abs(lng) > 18_000_000)
      throw new Error("Invalid route point");
    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

// Handles prepare Route Steps for this feature.
export function prepareRouteSteps(
  steps: { encoded: string; instruction: string }[] | undefined,
) {
  try {
    const decoded = steps?.map((step) => ({
      instruction: step.instruction.trim(),
      points: decode(step.encoded),
    }));
    if (
      !decoded?.length ||
      !decoded.every((step) => step.points.length >= 2 && step.instruction)
    )
      return undefined;
    return decoded;
  } catch {
    return undefined;
  }
}

// Handles find Route Guidance for this feature.
export function findRouteGuidance(
  steps: NonNullable<ReturnType<typeof prepareRouteSteps>>,
  position: RescuePoint,
  accuracy: number,
) {
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 40)
    return { state: "weak" as const };
  const lngScale = 111_195 * Math.cos((position.lat * Math.PI) / 180);
  let travelled = 0;
  const ends: number[] = [];
  const candidates: { distance: number; along: number; step: number }[] = [];
  steps.forEach(({ points }, step) => {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      // Handles x for this feature.
      const x = (a.lng - position.lng) * lngScale,
        y = (a.lat - position.lat) * 111_195;
      // Handles dx for this feature.
      const dx = (b.lng - a.lng) * lngScale,
        dy = (b.lat - a.lat) * 111_195;
      const length = Math.hypot(dx, dy);
      if (length === 0) continue;
      const fraction = Math.min(
        1,
        Math.max(0, -(x * dx + y * dy) / (length * length)),
      );
      candidates.push({
        distance: Math.hypot(x + fraction * dx, y + fraction * dy),
        along: travelled + fraction * length,
        step,
      });
      travelled += length;
    }
    ends.push(travelled);
  });
  const nearest = candidates.reduce<(typeof candidates)[number] | undefined>(
    (best, candidate) =>
      !best || candidate.distance < best.distance ? candidate : best,
    undefined,
  );
  if (!nearest || nearest.distance > Math.max(25, accuracy * 1.5))
    return { state: "off_route" as const };
  if (
    candidates.some(
      (candidate) =>
        Math.abs(candidate.along - nearest.along) > 65 &&
        candidate.distance <= nearest.distance + accuracy,
    )
  )
    return { state: "weak" as const };
  const metres = Math.max(0, ends[nearest.step] - nearest.along);
  const next = steps[nearest.step + 1];
  return {
    state: "ready" as const,
    instruction: next?.instruction ?? "Continue to the submitted SOS location",
    metres,
  };
}
