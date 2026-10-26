import type { SosInput } from "./sosModel";
// UI command contract only. The eventual Functions adapter must validate identity,
// ownership and idempotency, persist original facts, then return a trusted receipt.
// Contact identifiers must stay private and must not be forwarded to Gemini.
export type SosReceipt = { reference: string; receivedAt: string };
export interface SosSubmissionService {
  submit(input: SosInput, command: { actorUid?: string; submissionKey: string; signal: AbortSignal }): Promise<SosReceipt>;
}
export const sosSubmissionService: SosSubmissionService = {
  async submit(_input, command) {
    if (!command.actorUid) throw new Error("Sign in before submitting a rescue request.");
    throw new Error("Rescue submission is currently unavailable. Your request has not been confirmed. Keep your details here and try again later.");
  },
};
