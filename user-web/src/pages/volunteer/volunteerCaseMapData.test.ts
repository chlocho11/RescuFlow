// Tests for volunteer Case Map Data.
import { beforeEach, expect, it, vi } from "vitest";
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
vi.mock("../../lib/firebase", () => ({
  auth: { currentUser: { uid: "test-volunteer", emailVerified: true } },
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));
import {
  parseCaseMap,
  caseMapItems,
  loadCaseMap,
} from "./volunteerCaseMapData";
const row = {
  reference: "TEST-1",
  receivedAt: "2026-11-22T00:00:00Z",
  status: "en_route",
  emergency: "Flood help",
  people: 2,
  priority: "high",
  position: { lat: 3.04, lng: 101.44 },
  isOwnAssignment: false,
  approximate: true,
};
it("projects only bounded validated safe summaries and preserves missing positions in list", () => {
  const page = parseCaseMap({
    records: [row, { ...row, reference: "TEST-2", position: null }],
    total: 2,
    limit: 200,
    offset: 0,
  });
  expect(page.records).toHaveLength(2);
  expect(caseMapItems(page.records)).toHaveLength(1);
  expect(caseMapItems(page.records)[0]).toMatchObject({
    id: "TEST-1",
    status: "High",
    caseStatus: "en_route",
    ownAssignment: false,
  });
});
it("rejects precise unowned points, contradictory ownership, invalid statuses and oversized pages", () => {
  for (const record of [
    { ...row, position: { lat: 3.04123, lng: 101.44 } },
    { ...row, approximate: false },
    { ...row, status: "completed" },
    { ...row, priority: "critical" },
    { ...row, isOwnAssignment: true, approximate: true },
  ]) {
    expect(() =>
      parseCaseMap({ records: [record], total: 1, limit: 200, offset: 0 }),
    ).toThrow();
  }
  expect(() =>
    parseCaseMap({ records: [row], total: 0, limit: 200, offset: 0 }),
  ).toThrow();
});
it("keeps own exact assigned position and rejects nonfinite coordinates", () => {
  const page = parseCaseMap({
    records: [
      {
        ...row,
        isOwnAssignment: true,
        approximate: false,
        position: { lat: 3.041234, lng: 101.442345 },
      },
    ],
    total: 1,
    limit: 200,
    offset: 0,
  });
  expect(page.records[0].position?.lat).toBe(3.041234);
  expect(() =>
    parseCaseMap({
      records: [{ ...row, position: { lat: Infinity, lng: 101.44 } }],
      total: 1,
      limit: 200,
      offset: 0,
    }),
  ).toThrow();
});

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(auth, {
    currentUser: { uid: "test-volunteer", emailVerified: true },
  });
});
it("uses private paginated RPC, abort signal and strips unexpected sensitive keys", async () => {
  const abortSignal = vi.fn().mockResolvedValue({
    data: {
      records: [
        {
          ...row,
          uid: "private",
          description: "private",
          contact: "private",
        },
      ],
      total: 1,
      limit: 200,
      offset: 0,
    },
    error: null,
  });
  vi.mocked(supabase.rpc).mockReturnValue({ abortSignal } as never);
  const controller = new AbortController();
  const page = await loadCaseMap("test-volunteer", controller.signal);
  expect(supabase.rpc).toHaveBeenCalledWith("volunteer_case_map", {
    p_limit: 200,
    p_offset: 0,
  });
  expect(abortSignal).toHaveBeenCalledWith(controller.signal);
  expect(JSON.stringify(page)).not.toContain("private");
});
it("rejects missing, mismatched and unverified identity before RPC", async () => {
  for (const uid of [undefined, "other"])
    await expect(
      loadCaseMap(uid, new AbortController().signal),
    ).rejects.toThrow();
  Object.assign(auth, {
    currentUser: { uid: "test-volunteer", emailVerified: false },
  });
  await expect(
    loadCaseMap("test-volunteer", new AbortController().signal),
  ).rejects.toThrow();
  expect(supabase.rpc).not.toHaveBeenCalled();
});
it("rejects failures and identity changes while a request settles", async () => {
  const abortSignal = vi.fn().mockImplementation(async () => {
    Object.assign(auth, {
      currentUser: { uid: "different", emailVerified: true },
    });
    return {
      data: { records: [row], total: 1, limit: 200, offset: 0 },
      error: null,
    };
  });
  vi.mocked(supabase.rpc).mockReturnValue({ abortSignal } as never);
  await expect(
    loadCaseMap("test-volunteer", new AbortController().signal),
  ).rejects.toThrow();
  Object.assign(auth, {
    currentUser: { uid: "test-volunteer", emailVerified: true },
  });
  abortSignal.mockResolvedValue({ data: null, error: { code: "42501" } });
  await expect(
    loadCaseMap("test-volunteer", new AbortController().signal),
  ).rejects.toThrow();
});

it("settles an aborted request even when the transport ignores cancellation", async () => {
  vi.mocked(supabase.rpc).mockReturnValue({
    abortSignal: () => new Promise(() => {}),
  } as never);
  const controller = new AbortController();
  const result = loadCaseMap("test-volunteer", controller.signal);
  controller.abort();
  await expect(result).rejects.toThrow();
});
