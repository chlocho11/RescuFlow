// Tests for onboarding Service.
import { beforeEach, expect, it, vi } from "vitest";
const fixture = vi.hoisted(() => ({
  auth: {
    currentUser: null as null | {
      uid: string;
      emailVerified: boolean;
      getIdToken: ReturnType<typeof vi.fn<() => Promise<string>>>;
    },
  },
  read: vi.fn(),
  command: vi.fn(async () => ({ data: { saved: true }, error: null })),
}));
vi.unmock("./onboardingService");
vi.mock("../../lib/firebase", () => ({ auth: fixture.auth }));
vi.mock("../../lib/supabase", () => ({
  supabase: { from: fixture.read, functions: { invoke: fixture.command } },
}));
vi.mock("../../lib/firebaseAccess", () => ({
  firebaseAccessToken: async () => fixture.auth.currentUser?.getIdToken(),
}));
import {
  onboardingService,
  hasVolunteerWorkspaceAccess,
  readVolunteerApplicationStatus,
} from "./onboardingService";
const input = {
  fullName: "Fictional Applicant",
  phone: "0123456789",
  icNumber: "000101010001",
  contactEmail: "fixture@example.test",
};
beforeEach(() => {
  vi.clearAllMocks();
  fixture.auth.currentUser = {
    uid: "a",
    emailVerified: true,
    getIdToken: vi.fn(async () => "token"),
  };
});
it("does not send one person's profile after the signed-in account changes", async () => {
  let finish!: (value: string) => void;
  fixture.auth.currentUser!.getIdToken.mockImplementation(
    () =>
      new Promise<string>((resolve) => {
        finish = resolve;
      }),
  );
  const saving = onboardingService.submit("a", "citizen", input);
  fixture.auth.currentUser = {
    uid: "b",
    emailVerified: true,
    getIdToken: vi.fn(),
  };
  finish("token");
  await expect(saving).rejects.toThrow();
  expect(fixture.command).not.toHaveBeenCalled();
});
it("binds the server command to the initiating UID without sending client approval", async () => {
  await onboardingService.submit("a", "citizen", input);
  expect(fixture.command).toHaveBeenCalledWith("registration", {
    body: {
      action: "citizen",
      fullName: input.fullName,
      phone: input.phone,
      icNumber: input.icNumber,
      expectedUid: "a",
    },
  });
});

// Handles application Read for this feature.

function applicationRead(data: unknown, error: unknown = null) {
  const result = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    abortSignal: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(async () => ({ data, error })),
  };
  fixture.read.mockReturnValue(result);
  return result;
}
it("reads only the signed-in applicant status for Volunteer updates", async () => {
  const read = applicationRead({ status: "pending" });
  expect(
    await readVolunteerApplicationStatus("a", new AbortController().signal),
  ).toBe("pending");
  expect(read.select).toHaveBeenCalledWith("status:application_status");
  expect(read.eq).toHaveBeenCalledWith("firebase_uid", "a");
});
it.each([null, "2026-11-21T00:00:00Z"])(
  "allows an approved Volunteer regardless of legacy acknowledgement %s",
  async (acknowledgement) => {
    applicationRead({
      status: "approved",
      approval_acknowledged_at: acknowledgement,
    });
    expect(
      await hasVolunteerWorkspaceAccess("a", new AbortController().signal),
    ).toBe(true);
  },
);
it.each(["pending", "rejected", "revoked", undefined])(
  "does not grant workspace access for %s",
  async (status) => {
    applicationRead({
      status,
      approval_acknowledged_at: "2026-11-21T00:00:00Z",
    });
    expect(
      await hasVolunteerWorkspaceAccess("a", new AbortController().signal),
    ).toBe(false);
  },
);
it("does not grant workspace access for a missing application or failed read", async () => {
  applicationRead(null);
  expect(
    await hasVolunteerWorkspaceAccess("a", new AbortController().signal),
  ).toBe(false);
  applicationRead(null, new Error("Read failed"));
  await expect(
    hasVolunteerWorkspaceAccess("a", new AbortController().signal),
  ).rejects.toThrow("Read failed");
});
it("rejects a changed or unverified identity during the approval lookup", async () => {
  const read = applicationRead({ status: "approved" });
  read.maybeSingle.mockImplementation(async () => {
    fixture.auth.currentUser = {
      uid: "b",
      emailVerified: true,
      getIdToken: vi.fn(),
    };
    return { data: { status: "approved" }, error: null };
  });
  await expect(
    hasVolunteerWorkspaceAccess("a", new AbortController().signal),
  ).rejects.toThrow();
  fixture.auth.currentUser = {
    uid: "a",
    emailVerified: false,
    getIdToken: vi.fn(),
  };
  await expect(
    hasVolunteerWorkspaceAccess("a", new AbortController().signal),
  ).rejects.toThrow();
});
