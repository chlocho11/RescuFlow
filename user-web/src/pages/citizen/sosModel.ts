// Logic and data helpers for sos Model.
import type { ProfileContact } from "../common/profileContact";
export type RescuePoint = { lat: number; lng: number };
export type RescueLocation = {
  point?: RescuePoint;
  address: string;
  confirmed: boolean;
  observedAt?: string;
  accuracy?: number;
};
export type SosInput = {
  location: RescueLocation;
  emergency: string;
  waterLevel: string;
  reportedUrgency: string;
  people: number | "";
  extraHelp: string[];
  description: string;
  photos: File[];
  contact?: ProfileContact;
};
// Handles empty Sos Input for this feature.
export const emptySosInput = (): SosInput => ({
  location: { address: "", confirmed: false },
  emergency: "",
  waterLevel: "",
  reportedUrgency: "",
  people: "",
  extraHelp: [],
  description: "",
  photos: [],
});
// Handles sos Photo Limit for this feature.
export const sosPhotoLimit = 2;
// Handles sos Photo Issue for this feature.
export function sosPhotoIssue(file: File): string | null {
  if (!["image/jpeg", "image/png"].includes(file.type))
    return "Choose a JPEG or PNG photo.";
  if (file.size === 0) return "This photo is empty. Choose another photo.";
  if (file.size > 1048576)
    return "This photo is over 1 MB. Choose a smaller photo.";
  return null;
}
// Handles valid Point for this feature.
export function validPoint(point?: RescuePoint) {
  return (
    !!point &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lng) <= 180
  );
}
// Handles validate Sos for this feature.
export function validateSos(input: SosInput): string | null {
  if (!validPoint(input.location.point) || !input.location.confirmed)
    return "Choose and confirm where help is needed.";
  if (!input.emergency) return "Choose the flood emergency type.";
  if (!input.waterLevel) return "Choose the water level, or select Not sure.";
  if (!Number.isInteger(input.people) || Number(input.people) < 1)
    return "Enter the number of people needing help.";
  if (!input.description.trim())
    return "Describe the situation and the help needed.";
  if (input.photos.length > sosPhotoLimit)
    return "You can add up to 2 photos. Remove one to add another.";
  for (const photo of input.photos) {
    const issue = sosPhotoIssue(photo);
    if (issue) return issue;
  }
  return null;
}
