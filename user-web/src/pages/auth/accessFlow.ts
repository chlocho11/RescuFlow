// Navigation intent only; this grants no role or operational authorisation.
export function safeReturnTo(value: string | null) {
  if (value === "/") return "/";
  return value && /^\/(sos|track|profile|requests\/[\w-]+(?:\/received)?|chat\/[\w-]+|volunteer\/(?:apply|profile|missions(?:\/[\w-]+)?|home|activity|map|more|settings|application-status|chat\/[\w-]+))$/.test(value) ? value : "/sos";
}
export function accessQuery(returnTo: string) { return `?returnTo=${encodeURIComponent(returnTo)}`; }
