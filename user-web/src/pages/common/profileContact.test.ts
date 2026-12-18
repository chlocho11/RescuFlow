// Tests for profile Contact.
import { beforeEach, expect, it, vi } from "vitest";
import { profileContactSource } from "./profileContact";
const state = vi.hoisted(() => ({
  auth: {
    currentUser: { uid: "owner", emailVerified: true } as {
      uid: string;
      emailVerified: boolean;
    } | null,
  },
  token: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  abort: vi.fn(),
  single: vi.fn(),
  from: vi.fn(),
}));
vi.mock("../../lib/firebase", () => ({ auth: state.auth }));
vi.mock("../../lib/firebaseAccess", () => ({
  firebaseAccessToken: state.token,
}));
vi.mock("../../lib/supabase", () => ({ supabase: { from: state.from } }));
// Handles row for this feature.
const row = () => ({
  uid: "owner",
  profileUid: "owner",
  schemaVersion: 1,
  fullName: "Test citizen",
  phone: "+60123456789",
});
// Handles read for this feature.
const read = (signal = new AbortController().signal, actorUid = "owner") =>
  profileContactSource.read({ actorUid, signal });
beforeEach(() => {
  vi.resetAllMocks();
  state.auth.currentUser = { uid: "owner", emailVerified: true };
  state.token.mockResolvedValue("token");
  state.from.mockReturnValue({ select: state.select });
  state.select.mockReturnValue({ eq: state.eq });
  state.eq.mockReturnValue({ abortSignal: state.abort });
  state.abort.mockReturnValue({ maybeSingle: state.single });
  state.single.mockResolvedValue({ data: row(), error: null });
});
it("reads only the verified owner contact JSON projection", async () => {
  expect(await read()).toEqual({
    fullName: "Test citizen",
    phone: "+60123456789",
  });
  expect(state.from).toHaveBeenCalledWith("citizen_profiles");
  expect(state.select).toHaveBeenCalledWith(
    "uid:firebase_uid,profileUid:profile_data->>uid,schemaVersion:profile_data->schemaVersion,fullName:profile_data->>fullName,phone:profile_data->>phone",
  );
  expect(state.eq).toHaveBeenCalledWith("firebase_uid", "owner");
});
it.each([
  null,
  { uid: "different", emailVerified: true },
  { uid: "owner", emailVerified: false },
])(
  "rejects unavailable or mismatched identity before query: %j",
  async (identity) => {
    state.auth.currentUser = identity;
    await expect(read()).rejects.toThrow();
    expect(state.from).not.toHaveBeenCalled();
  },
);
it("does not read a profile for preview or missing UID", async () => {
  expect(
    await profileContactSource.read({ signal: new AbortController().signal }),
  ).toBeNull();
  expect(state.from).not.toHaveBeenCalled();
});
it("rejects account changes during access provisioning", async () => {
  state.token.mockImplementation(async () => {
    state.auth.currentUser = { uid: "other", emailVerified: true };
    return "token";
  });
  await expect(read()).rejects.toThrow();
  expect(state.from).not.toHaveBeenCalled();
});
it("rejects account changes while the query is pending", async () => {
  state.single.mockImplementation(async () => {
    state.auth.currentUser = { uid: "other", emailVerified: true };
    return { data: row(), error: null };
  });
  await expect(read()).rejects.toThrow();
});
it.each([
  { ...row(), uid: "other" },
  { ...row(), profileUid: "other" },
  { ...row(), schemaVersion: 2 },
  { ...row(), phone: "" },
  { ...row(), fullName: 123 },
])("rejects invalid owner or contact fields: %j", async (data) => {
  state.single.mockResolvedValue({ data, error: null });
  await expect(read()).rejects.toThrow();
});
it("distinguishes missing saved contact from failed reads", async () => {
  state.single.mockResolvedValue({ data: null, error: null });
  expect(await read()).toBeNull();
  state.single.mockResolvedValue({
    data: null,
    error: new Error("private backend detail"),
  });
  await expect(read()).rejects.toThrow("Contact details could not be loaded");
});
it("rejects cancellation before accessing identity or querying", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(read(controller.signal)).rejects.toThrow();
  expect(state.token).not.toHaveBeenCalled();
});
it("rejects cancellation even if the transport completes with data", async () => {
  const controller = new AbortController();
  state.single.mockImplementation(async () => {
    controller.abort();
    return { data: row(), error: null };
  });
  await expect(read(controller.signal)).rejects.toThrow();
});
