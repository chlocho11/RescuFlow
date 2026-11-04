import { beforeEach, expect, it, vi } from "vitest";
const fixture = vi.hoisted(() => ({
  auth: { currentUser: null as null | { uid: string; emailVerified: boolean; getIdToken: ReturnType<typeof vi.fn<() => Promise<string>>> } },
  command: vi.fn(async () => ({ data: { saved: true }, error: null })),
}));
vi.unmock("./onboardingService");
vi.mock("../../lib/firebase", () => ({ auth: fixture.auth }));
vi.mock("../../lib/supabase", () => ({ supabase: { functions: { invoke: fixture.command } } }));
vi.mock("../../lib/firebaseAccess", () => ({ firebaseAccessToken: async () => fixture.auth.currentUser?.getIdToken() }));
import { onboardingService } from "./onboardingService";
const input = { fullName: "Fictional Applicant", phone: "0123456789", icNumber: "000101010001", contactEmail: "fixture@example.test" };
beforeEach(() => { vi.clearAllMocks(); fixture.auth.currentUser = { uid: "a", emailVerified: true, getIdToken: vi.fn(async () => "token") }; });
it("does not send one person's profile after the signed-in account changes", async () => {
  let finish!: (value: string) => void;
  fixture.auth.currentUser!.getIdToken.mockImplementation(() => new Promise<string>(resolve => { finish = resolve; }));
  const saving = onboardingService.submit("a", "citizen", input);
  fixture.auth.currentUser = { uid: "b", emailVerified: true, getIdToken: vi.fn() };
  finish("token");
  await expect(saving).rejects.toThrow();
  expect(fixture.command).not.toHaveBeenCalled();
});
it("binds the server command to the initiating UID without sending client approval", async () => {
  await onboardingService.submit("a", "citizen", input);
  expect(fixture.command).toHaveBeenCalledWith("registration", { body: { action: "citizen", fullName: input.fullName, phone: input.phone, icNumber: input.icNumber, expectedUid: "a" } });
});
