import type { ProfileContact } from "../common/profileContact";
import type { ReportPhoto } from "./ReportPhotos";
import type { RescuePoint } from "./sosModel";
// Presentation labels, not a final database schema or server transition policy.
export type RequestStatus = "Under review" | "Approved" | "Assigned" | "En route" | "Assistance in progress" | "Completed" | "Rejected" | "Cancelled";
export type TrackingRecord = {
  reference: string; title: string; area: string; submittedAt: string; status: RequestStatus;
  original: { people: number; emergency: string; waterLevel: string; extraHelp: string[]; description: string; point?: RescuePoint; reportedUrgency?: string };
  history: { label: string; at?: string }[];
  contact?: ProfileContact;
  photos?: ReportPhoto[];
  reviewNote?: string;
  volunteer?: { name: string; operationalId: string; position?: { point: RescuePoint; observedAt: string; accuracy?: number } };
};
export type TrackingSnapshot = { status: "ready" | "unavailable"; records: TrackingRecord[] };
export type TrackingContext = { actorUid?: string; signal: AbortSignal };
export interface TrackingSource {
  // Trusted service must enforce UID ownership; never download private cases to filter locally.
  load(context: TrackingContext): Promise<TrackingSnapshot>;
  cancel(reference: string, context: TrackingContext): Promise<TrackingRecord>;
  subscribe?(context: TrackingContext, next: (value: TrackingSnapshot) => void): () => void;
}
export const trackingSource: TrackingSource = {
  async load() { return { status: "unavailable", records: [] }; },
  async cancel() { throw new Error("Cancellation is unavailable. The request status has not changed."); },
};
export function canRequestCancellation(status: RequestStatus) { return status === "Under review" || status === "Approved"; }
export function requestTime(value: string) { return new Date(value).toLocaleString("en-MY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
