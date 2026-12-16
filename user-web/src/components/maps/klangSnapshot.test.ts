// Tests for klang Snapshot.
import { afterEach, expect, it, vi } from "vitest";
import { loadKlangSnapshot } from "./klangSnapshot";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("loads the local Supabase river snapshot and keeps rainfall and warnings separate", async () => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-11-09T13:59:00Z"));
  vi.stubEnv("VITE_LOCAL_JPS_PUBLISHABLE_KEY", "local-test-key");
  const rows = [
    {
      gauge_id: "0232961WL",
      observed_at: "2026-11-09T13:45:00Z",
      level_m: null,
    },
    { gauge_id: "3015402", observed_at: "2026-11-09T13:45:00Z", level_m: 2.51 },
    {
      gauge_id: "0220301WL",
      observed_at: "2026-11-09T13:45:00Z",
      level_m: 0.35,
    },
    {
      gauge_id: "0232961WL",
      observed_at: "2026-11-09T13:30:00Z",
      level_m: 1.02,
    },
  ];
  const request = vi.fn(async () => Response.json(rows));
  vi.stubGlobal("fetch", request);
  const snapshot = await loadKlangSnapshot(new AbortController().signal);

  expect(request).toHaveBeenCalledWith(
    expect.stringMatching(
      /^http:\/\/127\.0\.0\.1:54321\/rest\/v1\/jps_klang_river_observations\?/,
    ),
    expect.objectContaining({ headers: { apikey: "local-test-key" } }),
  );
  expect(snapshot.records).toHaveLength(3);
  const lombong = snapshot.records.find(
    (record) => record.id === "jps-0232961WL",
  );
  expect(lombong?.fields).toEqual(
    expect.arrayContaining([
      { label: "Level", value: "Missing at 9:45 PM MYT" },
      { label: "Last available level", value: "1.02 m at 9:30 PM MYT" },
    ]),
  );
  expect(lombong?.fields?.some((field) => field.label.includes("rain"))).toBe(
    false,
  );
  expect(snapshot.officialWarningCheck?.description).toContain(
    "Check the official JPS",
  );
});

it("labels old measured values stale and preserves a missing observation", async () => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-11-09T14:15:00Z"));
  vi.stubEnv("VITE_LOCAL_JPS_PUBLISHABLE_KEY", "local-test-key");
  vi.stubGlobal("fetch", async () =>
    Response.json([
      {
        gauge_id: "0232961WL",
        observed_at: "2026-11-09T13:45:00Z",
        level_m: null,
      },
      {
        gauge_id: "3015402",
        observed_at: "2026-11-09T13:45:00Z",
        level_m: 2.51,
      },
      {
        gauge_id: "0220301WL",
        observed_at: "2026-11-09T14:00:00Z",
        level_m: 0.35,
      },
      {
        gauge_id: "0232961WL",
        observed_at: "2026-11-09T13:30:00Z",
        level_m: 1.02,
      },
    ]),
  );

  const snapshot = await loadKlangSnapshot(new AbortController().signal);
  // Handles fields for this feature.
  const fields = (gaugeId: string) =>
    snapshot.records.find((record) => record.id === `jps-${gaugeId}`)?.fields;
  expect(fields("0232961WL")).toEqual(
    expect.arrayContaining([
      { label: "Level", value: "Missing at 9:45 PM MYT" },
      { label: "Last available level", value: "1.02 m at 9:30 PM MYT (stale)" },
    ]),
  );
  expect(fields("3015402")).toContainEqual({
    label: "Level",
    value: "2.51 m at 9:45 PM MYT (stale)",
  });
  expect(fields("0220301WL")).toContainEqual({
    label: "Level",
    value: "0.35 m at 10:00 PM MYT",
  });
});
