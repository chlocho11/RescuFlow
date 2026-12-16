// Logic and data helpers for access Flow.
// Navigation intent only; this grants no role or operational authorisation.
// Handles safe Return To for this feature.
export function safeReturnTo(value: string | null) {
  if (value === "/" || value === "/settings#town-preferences") return value;
  return value &&
    /^\/(sos|track|profile|requests\/[\w-]+(?:\/received)?|chat\/[\w-]+|volunteer\/(?:apply|profile|missions(?:\/[\w-]+)?|home|activity|map|more|settings|application-status|chat\/[\w-]+))$/.test(
      value,
    )
    ? value
    : "/sos";
}
// Handles access Query for this feature.
export function accessQuery(returnTo: string) {
  return `?returnTo=${encodeURIComponent(returnTo)}`;
}
// Handles is Volunteer Mission Path for this feature.
export function isVolunteerMissionPath(value: string | null): value is string {
  return (
    !!value && /^\/volunteer\/(missions(?:\/[\w-]+)?|activity)$/.test(value)
  );
}
// Handles is Volunteer Workspace Path for this feature.
export function isVolunteerWorkspacePath(value: string): boolean {
  return (
    isVolunteerMissionPath(value) ||
    /^\/volunteer\/(home|map|more|settings|chat\/[\w-]+)$/.test(value)
  );
}
