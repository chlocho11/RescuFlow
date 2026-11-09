import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import type { ProfileContact } from "../common/profileContact";
import type { ReportPhoto } from "./ReportPhotos";
import type { RescuePoint, SosInput } from "./sosModel";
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
  cancel?(reference: string, context: TrackingContext): Promise<TrackingRecord>;
  subscribe?(context: TrackingContext, next: (value: TrackingSnapshot) => void): () => void;
}
const reviewStatus = { under_review: "Under review", approved: "Approved", rejected: "Rejected", assigned: "Assigned" } as const;
async function loadPhoto(reference: string, ordinal: number, actorUid: string, signal: AbortSignal) {
  const { data, error } = await supabase.from("citizen_sos_photos").select("mime,base64")
    .eq("reference", reference).eq("ordinal", ordinal).abortSignal(signal).single();
  if (error || auth.currentUser?.uid !== actorUid || !data || !["image/jpeg", "image/png"].includes(data.mime)) {
    throw new Error("Photo unavailable.");
  }
  return `data:${data.mime};base64,${data.base64}`;
}
export const trackingSource: TrackingSource = {
  async load({ actorUid, signal }) {
    if (!actorUid || auth.currentUser?.uid !== actorUid) return { status: "unavailable", records: [] };
    const baseFields = "reference,received_at,original,citizen_sos_photos(ordinal,name)";
    const read = (fields: string) => supabase.from("citizen_sos_requests").select(fields)
      .eq("uid", actorUid).order("received_at", { ascending: false }).abortSignal(signal);
    const reviewFields = `${baseFields},status,reviewed_at,review_note`;
    let latest = await read(`${reviewFields},assigned_at`);
    if (latest.error?.code === "42703") latest = await read(reviewFields);
    const { data, error } = latest.error?.code === "42703" ? await read(baseFields) : latest;
    if (error || auth.currentUser?.uid !== actorUid) return { status: "unavailable", records: [] };
    type Row = { reference: string; received_at: string; original: Omit<SosInput, "photos" | "people"> & { people: number }; status?: keyof typeof reviewStatus; reviewed_at?: string | null; review_note?: string | null; assigned_at?: string | null; citizen_sos_photos: { ordinal: number; name: string }[] };
    const records: TrackingRecord[] = ((data ?? []) as unknown as Row[]).map(row => {
      const facts = row.original;
      const status = row.status ? reviewStatus[row.status] : "Under review";
      return {
        reference: row.reference, title: facts.emergency, area: facts.location.address || "Pinned rescue location",
        submittedAt: row.received_at, status,
        original: { people: facts.people, emergency: facts.emergency, waterLevel: facts.waterLevel,
          extraHelp: facts.extraHelp, description: facts.description, point: facts.location.point, reportedUrgency: facts.reportedUrgency },
        contact: facts.contact, reviewNote: row.review_note ?? undefined,
        history: [
          { label: "Received", at: row.received_at },
          ...(row.reviewed_at ? [{ label: status === "Assigned" ? "Approved" : status, at: row.reviewed_at }] : []),
          ...(row.assigned_at ? [{ label: "Assigned", at: row.assigned_at }] : []),
        ],
        photos: row.citizen_sos_photos.sort((a, b) => a.ordinal - b.ordinal).map(photo => ({
          name: photo.name, loadUrl: signal => loadPhoto(row.reference, photo.ordinal, actorUid, signal),
        })),
      };
    });
    return { status: "ready", records };
  },
};
export function canRequestCancellation(status: RequestStatus) { return status === "Under review" || status === "Approved"; }
export function requestTime(value: string) { return new Date(value).toLocaleString("en-MY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
