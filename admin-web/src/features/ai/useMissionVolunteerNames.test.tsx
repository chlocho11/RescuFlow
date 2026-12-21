import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useMissionVolunteerNames } from "../../pages/useMissionVolunteerNames";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { rpc } }));

it("uses the reviewer projection and ignores unrelated results", async () => {
  rpc.mockReturnValue({ abortSignal: async () => ({ data: [{ reference: "one", volunteer_name: " Test Volunteer " }, { reference: "other", volunteer_name: "Ignored" }], error: null }) });
  const { result } = renderHook(() => useMissionVolunteerNames(["one"]));
  await waitFor(() => expect(result.current).toEqual({ one: "Test Volunteer" }));
  expect(rpc).toHaveBeenCalledWith("admin_mission_volunteer_names", { p_references: ["one"] });
});

it("shows no name if the server command is unavailable", async () => {
  rpc.mockReturnValue({ abortSignal: async () => ({ data: null, error: { message: "unavailable" } }) });
  const { result } = renderHook(() => useMissionVolunteerNames(["two"]));
  await waitFor(() => expect(rpc).toHaveBeenCalledWith("admin_mission_volunteer_names", { p_references: ["two"] }));
  expect(result.current).toEqual({});
});
