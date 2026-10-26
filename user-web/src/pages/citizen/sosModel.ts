import type { ProfileContact } from "../common/profileContact";
export type RescuePoint = { lat: number; lng: number };
export type RescueLocation = { point?: RescuePoint; address: string; confirmed: boolean; observedAt?: string; accuracy?: number };
export type SosInput = { location: RescueLocation; emergency: string; waterLevel: string; reportedUrgency: string; people: number | ""; extraHelp: string[]; description: string; photos: File[]; contact?: ProfileContact };
export const emptySosInput = (): SosInput => ({ location: { address: "", confirmed: false }, emergency: "", waterLevel: "", reportedUrgency: "", people: "", extraHelp: [], description: "", photos: [] });
export function validPoint(point?: RescuePoint) {
  return !!point && Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
}
export function validateSos(input: SosInput): string | null {
  if (!validPoint(input.location.point) || !input.location.confirmed) return "Choose and confirm where help is needed.";
  if (!input.emergency) return "Choose the flood emergency type.";
  if (!input.waterLevel) return "Choose the water level, or select Not sure.";
  if (!Number.isInteger(input.people) || Number(input.people) < 1) return "Enter the number of people needing help.";
  if (!input.description.trim()) return "Describe the situation and the help needed.";
  return null;
}
