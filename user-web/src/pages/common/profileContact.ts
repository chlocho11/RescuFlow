export type ProfileContact = { fullName: string; phone: string };
export interface ProfileContactSource {
  // A real adapter must read only the authenticated owner's contact projection.
  // IC and identity documents must not enter SOS contact or AI payloads.
  read(context: { actorUid?: string; signal: AbortSignal }): Promise<ProfileContact | null>;
}
export const profileContactSource: ProfileContactSource = {
  // Persistent profiles are not connected. Never substitute a scenario profile.
  async read() { return null; },
};
