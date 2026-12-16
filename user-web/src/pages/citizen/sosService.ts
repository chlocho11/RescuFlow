// Logic and data helpers for sos Service.
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import { validateSos } from "./sosModel";
import type { SosInput } from "./sosModel";
export type SosReceipt = { reference: string; receivedAt: string };
export interface SosSubmissionService {
  submit(
    input: SosInput,
    command: { actorUid?: string; submissionKey: string; signal: AbortSignal },
  ): Promise<SosReceipt>;
}
// Handles encode Photo for this feature.
async function encodePhoto(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return { name: file.name, mime: file.type, base64: btoa(binary) };
}
// Handles sos Submission Service for this feature.
export const sosSubmissionService: SosSubmissionService = {
  async submit(input, { actorUid, submissionKey, signal }) {
    if (!actorUid || auth.currentUser?.uid !== actorUid)
      throw new Error("Sign in before submitting a rescue request.");
    const issue = validateSos(input);
    if (issue) throw new Error(issue);
    const { photos, ...original } = input;
    const attachments = await Promise.all(photos.map(encodePhoto));
    signal.throwIfAborted();
    const { data, error } = await supabase
      .rpc("submit_citizen_sos", {
        p_expected_uid: actorUid,
        p_submission_key: submissionKey,
        p_original: original,
        p_photos: attachments,
      })
      .abortSignal(signal);
    if (auth.currentUser?.uid !== actorUid)
      throw new Error("Your account changed. Sign in again to check Track.");
    if (error?.code === "22023")
      throw new Error(
        "Check your rescue details and use valid JPEG or PNG photos before trying again.",
      );
    if (error?.code === "42501")
      throw new Error("Sign in with your verified account before submitting.");
    if (
      error ||
      typeof data?.reference !== "string" ||
      !data.reference ||
      !Number.isFinite(Date.parse(data.receivedAt))
    ) {
      throw new Error(
        "Submission could not be confirmed. Try again with this request or check Track before starting a new one.",
      );
    }
    return { reference: data.reference, receivedAt: data.receivedAt };
  },
};
