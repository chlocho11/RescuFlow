// Navigation intent only; this grants no role or operational authorisation.
export function safeReturnTo(value: string | null) {
  return value && /^\/(sos|track|profile|requests\/[\w-]+(?:\/received)?|volunteer\/(?:apply|profile|missions|home))$/.test(value) ? value : "/sos";
}
export function accessQuery(returnTo: string) { return `?returnTo=${encodeURIComponent(returnTo)}`; }
