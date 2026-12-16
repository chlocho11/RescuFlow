// Tests for published Monitoring.
import { afterEach, expect, it, vi } from "vitest";
import {
  loadMonitoringPayload,
  readPublishedMonitoring,
  resetPublishedMonitoring,
} from "./publishedMonitoring";
const payload = {
  schemaVersion: 1,
  retrievedAt: "2026-12-07T00:00:00Z",
  stations: [],
};
const published = {
  kind: "water",
  payload,
  revision: 2,
  publishedAt: "2026-12-07T00:00:00Z",
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  resetPublishedMonitoring();
});
// Handles configured for this feature.
function configured() {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-test");
}
it("loads a published public snapshot without contacting a government source", async () => {
  configured();
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(published)),
  );
  vi.stubGlobal("fetch", fetcher);
  expect(
    await loadMonitoringPayload(
      "water",
      "/data/jps-water-levels.json",
      new AbortController().signal,
    ),
  ).toEqual(payload);
  expect(fetcher).toHaveBeenCalledOnce();
  expect(String(fetcher.mock.calls[0][0])).toBe(
    "https://example.supabase.co/rest/v1/rpc/get_monitoring_snapshot",
  );
});
it("uses the bundled snapshot before the first Admin publication", async () => {
  configured();
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response("null"))
    .mockResolvedValueOnce(new Response(JSON.stringify(payload)));
  vi.stubGlobal("fetch", fetcher);
  expect(
    await loadMonitoringPayload(
      "water",
      "/data/jps-water-levels.json",
      new AbortController().signal,
    ),
  ).toEqual(payload);
  expect(fetcher.mock.calls[1][0]).toBe("/data/jps-water-levels.json");
});
it("retains a confirmed snapshot on failure instead of regressing to a bundled reading", async () => {
  configured();
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(published)))
    .mockRejectedValueOnce(Error("offline"));
  vi.stubGlobal("fetch", fetcher);
  await readPublishedMonitoring("water", new AbortController().signal, true);
  expect(
    await loadMonitoringPayload(
      "water",
      "/data/old.json",
      new AbortController().signal,
      true,
    ),
  ).toEqual(payload);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it("rejects mismatched kind and aborted reads", async () => {
  configured();
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () => new Response(JSON.stringify({ ...published, kind: "pps" })),
    ),
  );
  await expect(
    readPublishedMonitoring("water", new AbortController().signal, true),
  ).rejects.toThrow();
  const controller = new AbortController();
  controller.abort();
  await expect(
    readPublishedMonitoring("water", controller.signal),
  ).rejects.toThrow();
});
