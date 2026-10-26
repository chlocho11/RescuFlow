// Home projections, not a final Firestore schema. Trusted services must check UID
// ownership, approved eligibility and permitted changes; client flags are not locks.
export type ActiveMissionSummary = {
  reference: string; title: string; area: string; people: number;
  status: "Assigned" | "En route" | "Assistance in progress";
  history: { label: string; at?: string }[];
};
export type VolunteerHomeSnapshot = { status: "unavailable" } | {
  status: "ready"; available: boolean; activeMission: ActiveMissionSummary | null;
};
export type VolunteerHomeContext = { actorUid?: string; signal: AbortSignal };
export interface VolunteerHomeSource {
  load(context: VolunteerHomeContext): Promise<VolunteerHomeSnapshot>;
  setAvailability(available: boolean, context: VolunteerHomeContext): Promise<{ available: boolean }>;
}
export const volunteerHomeSource: VolunteerHomeSource = {
  async load() { return { status: "unavailable" }; },
  async setAvailability() { throw new Error("Availability could not be saved. Please try again later."); },
};
