// Tests for monitoring Refresh.
import { afterEach, expect, it, vi } from "vitest";
import {
  refreshMonitoring,
  monitoringRefreshSnapshot,
  monitoringUpdatedEvent,
} from "./monitoringRefresh";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("refreshes shared publications on the hosted app without contacting collection endpoints", async () => {
  vi.stubEnv("DEV", false);
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-test");
  const fetcher = vi.fn<typeof fetch>(async () => new Response("null"));
  vi.stubGlobal("fetch", fetcher);
  const update = vi.fn();
  window.addEventListener(monitoringUpdatedEvent, update);
  try {
    await refreshMonitoring();
    expect(fetcher).toHaveBeenCalledTimes(3);
    for (const call of fetcher.mock.calls)
      expect(String(call[0])).toBe(
        "https://example.supabase.co/rest/v1/rpc/get_monitoring_snapshot",
      );
    expect(update).toHaveBeenCalledOnce();
    expect(monitoringRefreshSnapshot().busy).toBe(false);
  } finally {
    window.removeEventListener(monitoringUpdatedEvent, update);
  }
});
