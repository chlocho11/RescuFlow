// Page contract, not a final Firestore schema. The trusted adapter must enforce UID ownership,
// private IC access and upload constraints before implementing persistence.
export type OnboardingInput = {
  fullName: string; phone: string; icNumber: string;
  contactEmail: string; organisation?: string; identityDocument?: File; certificate?: File;
};
export interface OnboardingService {
  submit(uid: string, role: "citizen" | "volunteer", input: OnboardingInput): Promise<void>;
}
export const onboardingService: OnboardingService = {
  async submit() { throw new Error("Saving is currently unavailable. Your details and documents have not been stored. Please try again later."); },
};
