// Logic and data helpers for profile Contact.
import { auth } from "../../lib/firebase";
import { firebaseAccessToken } from "../../lib/firebaseAccess";
import { supabase } from "../../lib/supabase";

export type ProfileContact = { fullName: string; phone: string };
export interface ProfileContactSource {
  read(context: {
    actorUid?: string;
    signal: AbortSignal;
  }): Promise<ProfileContact | null>;
}
// Handles profile Contact Source for this feature.
export const profileContactSource: ProfileContactSource = {
  async read({ actorUid, signal }) {
    signal.throwIfAborted();
    if (!actorUid) return null;
    const owner = auth.currentUser;
    // Handles require Owner for this feature.
    function requireOwner() {
      signal.throwIfAborted();
      if (
        !owner ||
        auth.currentUser !== owner ||
        owner.uid !== actorUid ||
        !owner.emailVerified
      )
        throw new Error(
          "Sign in and verify your email before loading contact details.",
        );
    }
    requireOwner();
    const token = await firebaseAccessToken();
    requireOwner();
    if (!token) throw new Error("Sign in before loading contact details.");
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(15000)]);
    // Project only contact and ownership fields: IC/documents must never enter this flow.
    const { data, error } = await supabase
      .from("citizen_profiles")
      .select(
        "uid:firebase_uid,profileUid:profile_data->>uid,schemaVersion:profile_data->schemaVersion,fullName:profile_data->>fullName,phone:profile_data->>phone",
      )
      .eq("firebase_uid", actorUid)
      .abortSignal(requestSignal)
      .maybeSingle();
    requireOwner();
    requestSignal.throwIfAborted();
    if (error)
      throw new Error(
        "Contact details could not be loaded. Use Edit to enter contact details for this request.",
      );
    if (!data) return null;
    const row = data as unknown as {
      uid: unknown;
      profileUid: unknown;
      schemaVersion: unknown;
      fullName: unknown;
      phone: unknown;
    };
    if (
      row.uid !== actorUid ||
      row.profileUid !== actorUid ||
      row.schemaVersion !== 1 ||
      typeof row.fullName !== "string" ||
      !row.fullName.trim() ||
      typeof row.phone !== "string" ||
      !row.phone.trim()
    )
      throw new Error(
        "Your saved contact details could not be read. Use Edit to enter contact details for this request.",
      );
    return { fullName: row.fullName.trim(), phone: row.phone.trim() };
  },
};
