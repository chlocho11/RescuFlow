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
    const { data, error } = await supabase.from("citizen_sos_requests").select("reference,received_at,original,citizen_sos_photos(ordinal,name)")
      .eq("uid", actorUid).order("received_at", { ascending: false }).abortSignal(signal);
    if (error || auth.currentUser?.uid !== actorUid) return { status: "unavailable", records: [] };
    const records: TrackingRecord[] = (data ?? []).map((row: { reference: string; received_at: string; original: Omit<SosInput, "photos" | "people"> & { people: number }; citizen_sos_photos: { ordinal: number; name: string }[] }) => {
      const facts = row.original;
      return {
        reference: row.reference, title: facts.emergency, area: facts.location.address || "Pinned rescue location",
        submittedAt: row.received_at, status: "Under review",
        original: { people: facts.people, emergency: facts.emergency, waterLevel: facts.waterLevel,
          extraHelp: facts.extraHelp, description: facts.description, point: facts.location.point, reportedUrgency: facts.reportedUrgency },
        contact: facts.contact, history: [{ label: "Received", at: row.received_at }],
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
