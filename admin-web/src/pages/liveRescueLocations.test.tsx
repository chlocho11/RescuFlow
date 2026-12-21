import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useLiveRescueLocations } from "./liveRescueLocations";

const responseQueue = vi.hoisted(() => ({
  items: [] as Array<{ data: unknown; error: unknown }>,
}));

vi.mock("../../../user-web/src/lib/supabase", () => ({
  supabase: {
    rpc: vi.fn(() => ({
      abortSignal: vi.fn(async () => responseQueue.items.shift()),
    })),
  },
}));

beforeEach(() => {
  responseQueue.items = [];
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value: true,
  });
});

afterEach(() => cleanup());

it("keeps the last received fix visible when the next feed request fails", async () => {
  const fix = {
    reference: "case",
    participant: "citizen",
    latitude: 3.1,
    longitude: 101.5,
    accuracy: 10,
    observed_at: new Date(Date.now() - 60_000).toISOString(),
  };
  responseQueue.items.push(
    { data: [fix], error: null },
    { data: null, error: { message: "offline" } },
  );
  const { result } = renderHook(() => useLiveRescueLocations(true));

  await waitFor(() => expect(result.current.locations).toEqual([fix]));
  act(() => result.current.refresh());
  await waitFor(() => expect(result.current.error).toBe(true), {
    timeout: 4_000,
  });

  expect(result.current.locations).toEqual([fix]);
});
